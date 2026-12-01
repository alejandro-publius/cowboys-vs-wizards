from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
needle = (root / 'receipt-specimen.txt').resolve()
cli = str(Path.home() / '.local/bin/kiro-cli')
fixture_before = needle.read_bytes()
needle_value = fixture_before.decode().strip()
events = []
chunks = []
tool_reads = []
seen_read = False
seq = 0

with (root / 'acp.stderr').open('w') as stderr, subprocess.Popen(
    [cli, 'acp', '--agent-engine=v3'], text=True, stdin=subprocess.PIPE,
    stdout=subprocess.PIPE, stderr=stderr, cwd=root
) as proc:
    def send(obj):
        proc.stdin.write(json.dumps({'jsonrpc':'2.0', **obj}) + '\n')
        proc.stdin.flush()

    def request(method, params):
        global seq, seen_read
        seq += 1
        request_id = seq
        events.append(method)
        send({'id':request_id,'method':method,'params':params})
        for line in proc.stdout:
            packet = json.loads(line)
            if packet.get('id') == request_id and 'method' not in packet:
                if 'error' in packet:
                    raise RuntimeError(packet['error'])
                return packet['result']
            if 'id' in packet and 'method' in packet:
                method = packet['method']
                details = packet.get('params', {})
                if method == 'fs/read_text_file' and Path(details.get('path', '')).resolve() == needle:
                    seen_read = True
                    send({'id':packet['id'],'result':{'content':needle.read_text()}})
                elif method == 'session/request_permission':
                    send({'id':packet['id'],'result':{'outcome':{'outcome':'cancelled'}}})
                else:
                    send({'id':packet['id'],'error':{'code':-32601,'message':'Unsupported client method'}})
            if packet.get('method') == 'session/update':
                update = packet.get('params', {}).get('update', {})
                if update.get('sessionUpdate') == 'agent_message_chunk':
                    chunks.append(update.get('content', {}).get('text', ''))
                if 'tool_call' in update.get('sessionUpdate', ''):
                    tool_reads.append(update)
        raise EOFError(f'Kiro ended before {method}')

    hello = request('initialize', {'protocolVersion':1, 'clientInfo':{'name':'Showdown Vim ACP verification','version':'1.0.0'},'clientCapabilities':{'fs':{'readTextFile':True,'writeTextFile':False}}})
    session = request('session/new', {'cwd':str(root),'mcpServers':[], '_meta':{'kiro':{'modelId':'claude-opus-5.5'}}})
    selected = next((option.get('currentValue') for option in session.get('configOptions', []) if option.get('category') == 'model' or option.get('id') == 'model'), None)
    prompt = sys.stdin.read()
    result = request('session/prompt', {'sessionId':session['sessionId'],'prompt':[{'type':'text','text':prompt}]})
    response = ''.join(chunks).strip()
    completed = [call for call in tool_reads if call.get('status') == 'completed']
    assert result.get('stopReason') == 'end_turn', result
    assert needle_value in response and needle_value not in prompt
    assert seen_read and len(completed) == 1, 'Expected one client-mediated file read'
    assert needle.read_bytes() == fixture_before, 'Read-only file probe changed bytes'
    assert selected == 'claude-opus-5.5', selected
    receipt = {
        'editor':'Vim', 'client':'stdio JSON-RPC adapter', 'agent':'Kiro CLI', 'protocolVersion':hello['protocolVersion'],
        'kiroVersion':subprocess.check_output([cli, '--version'], text=True).strip(),
        'methods':events,'sessionId':session['sessionId'], 'model':selected,
        'stopReason':result['stopReason'],'fixtureReturned':needle_value in response,
        'clientRead':seen_read, 'agentToolCompletions':len(completed),
        'fixtureSha256':sha256(fixture_before).hexdigest(), 'fixtureUnchanged':True
    }
    (root / 'acp-receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
    print(response)
    proc.terminate()
