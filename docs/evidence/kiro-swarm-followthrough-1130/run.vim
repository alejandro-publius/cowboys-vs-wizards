set nomore
let s:workspace = expand('%:p:h')
let s:adapter = fnamemodify(s:workspace, ':h') . '/acp_probe.py'
let s:stdout = system('python3 ' . shellescape(s:adapter) . ' ' . shellescape(s:workspace), getline(1, '$'))
if v:shell_error
  call writefile(split(s:stdout, '\n'), s:workspace . '/editor-error.txt')
  cquit
endif
enew
call setline(1, split(s:stdout, '\n'))
execute 'write! ' . fnameescape(s:workspace . '/editor-result.txt')
qa!
