using System;
using UnityEngine;

namespace FrontierKit.AssetHandoff
{
    [Serializable]
    public sealed class RecordedAttack
    {
        [Serializable] public sealed class Timing { public int fps; public float duration, contact, release; }
        [Serializable] public sealed class Troop { public string cardId; public int life; }
        [Serializable] public sealed class Position { public Troop[] cowboy; }
        [Serializable] public sealed class Move { public string type, target; public int targetLeft; }

        public string move, revision;
        public int seed;
        public Timing timing;
        public Position before, atContact;
        public Move[] events;

        public int BeforeLife => Life(before, events[0].target);
        public int ContactLife => Life(atContact, events[0].target);
        public int ContactFrame => Mathf.CeilToInt(timing.contact * timing.fps);

        public static RecordedAttack Read(TextAsset source)
        {
            var replay = JsonUtility.FromJson<RecordedAttack>(source.text);
            if (replay.timing == null || replay.timing.fps <= 0 || replay.timing.release <= 0 ||
                replay.timing.contact <= replay.timing.release || replay.timing.duration <= replay.timing.contact ||
                replay.events == null || replay.events.Length != 1 || replay.events[0].type != "attack" ||
                replay.ContactLife != replay.events[0].targetLeft || replay.ContactLife >= replay.BeforeLife)
                throw new InvalidOperationException("The replay needs one consistent timed attack event.");
            return replay;
        }

        static int Life(Position position, string target)
        {
            foreach (var troop in position.cowboy)
                if (troop != null && troop.cardId == target) return troop.life;
            throw new InvalidOperationException($"The recorded target {target} is missing.");
        }
    }

    public sealed class ReplayComparison : MonoBehaviour
    {
        public TextAsset replayFile;
        public GameObject[] leftOrbs, rightOrbs;
        public Transform[] bolts, rings;
        public Vector3[] targets;

        RecordedAttack replay;
        float elapsed;
        bool running;

        void Start() { Sample(0); }

        void Update()
        {
            if (!running) return;
            Sample(Mathf.Min(elapsed + Time.unscaledDeltaTime, replay.timing.duration));
            if (elapsed >= replay.timing.duration) running = false;
        }

        public void Sample(float seconds)
        {
            replay ??= RecordedAttack.Read(replayFile);
            elapsed = seconds;
            var hit = seconds >= replay.timing.contact;
            var life = hit ? replay.ContactLife : replay.BeforeLife;
            SetOrbs(leftOrbs, life);
            SetOrbs(rightOrbs, life);
            var flight = Mathf.InverseLerp(replay.timing.release, replay.timing.contact, seconds);
            var pulse = Mathf.Clamp01((seconds - replay.timing.contact) / 0.38f);
            for (var i = 0; i < targets.Length; i++)
            {
                var aim = targets[i] + Vector3.up * 0.95f;
                bolts[i].position = aim + Vector3.back * Mathf.Lerp(2.2f, 0f, flight);
                bolts[i].gameObject.SetActive(seconds >= replay.timing.release && !hit);
                rings[i].localScale = new Vector3(1.1f + pulse * 1.7f, 0.026f, 1.1f + pulse * 1.7f);
                rings[i].gameObject.SetActive(hit && pulse < 1f);
            }
        }

        public static int CountOrbs(GameObject[] orbs)
        {
            var count = 0;
            foreach (var orb in orbs) if (orb.activeSelf) count++;
            return count;
        }

        static void SetOrbs(GameObject[] orbs, int life)
        {
            for (var i = 0; i < orbs.Length; i++) orbs[i].SetActive(i < life);
        }

        void OnGUI()
        {
            if (replay == null) return;
            var button = new Rect(22, 23, 152, 36);
            GUI.SetNextControlName("Replay");
            var key = Event.current.type == EventType.KeyDown ? Event.current.keyCode : KeyCode.None;
            if (GUI.Button(button, "Replay attack (R)") || key == KeyCode.R)
            {
                Sample(0);
                running = true;
            }
            if (key == KeyCode.Space) running = !running;
            GUI.Label(new Rect(22, 66, 340, 36), $"{replay.move}   {elapsed:0.00}s   Life {CountOrbs(leftOrbs)} / {CountOrbs(rightOrbs)}");
        }
    }
}
