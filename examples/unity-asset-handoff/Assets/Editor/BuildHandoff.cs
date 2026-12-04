using System;
using System.IO;
using System.Security.Cryptography;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace FrontierKit.AssetHandoff
{
    public static class BuildHandoff
    {
        const string Models = "Assets/Models/";
        const string ReplayPath = "Assets/ReplayEvidence.json";
        const string Output = "proof-output";

        [Serializable]
        sealed class Proof
        {
            public string unity, move, revision, leftSha256, rightSha256;
            public int seed, fps, beforeFrame, contactFrame, leftBefore, rightBefore, leftContact, rightContact;
            public float contactSeconds;
        }

        [MenuItem("Frontier Kit/Build and verify replay scene")]
        public static void Run()
        {
            var left = LoadPrefab(Models + "VariantA.glb");
            var right = LoadPrefab(Models + "VariantB.glb");
            var source = AssetDatabase.LoadAssetAtPath<TextAsset>(ReplayPath);
            if (source == null) throw new FileNotFoundException("Replay fixture is missing.", ReplayPath);
            var replay = RecordedAttack.Read(source);
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var setup = new GameObject("Frontier Kit replay sample");
            var stage = setup.AddComponent<ReplayComparison>();
            stage.replayFile = source;
            stage.targets = new[] { new Vector3(-1.65f, 0.35f, 0), new Vector3(1.65f, 0.35f, 0) };
            stage.bolts = new Transform[2];
            stage.rings = new Transform[2];

            var palette = new[] { new Color(0.69f, 0.42f, 0.23f), new Color(0.34f, 0.38f, 0.63f) };
            var gold = MaterialFor("Life orb", new Color(1f, 0.65f, 0.28f), 0.55f);
            var flash = MaterialFor("Contact light", new Color(1f, 0.74f, 0.42f), 0.65f);
            stage.leftOrbs = Stands(stage, 0, left, replay.BeforeLife, palette[0], gold, flash);
            stage.rightOrbs = Stands(stage, 1, right, replay.BeforeLife, palette[1], gold, flash);
            Primitive(PrimitiveType.Cube, "Stage", new Vector3(0, -0.1f, 0), new Vector3(10, 0.2f, 6),
                MaterialFor("Dark saloon floor", new Color(0.15f, 0.105f, 0.12f), 0));

            RenderSettings.ambientLight = new Color(0.63f, 0.57f, 0.68f);
            var light = new GameObject("Lantern key").AddComponent<Light>();
            light.type = LightType.Directional;
            light.color = new Color(1, 0.88f, 0.78f);
            light.intensity = 1.35f;
            light.transform.rotation = Quaternion.Euler(47, -34, 0);
            var camera = new GameObject("Proof camera", typeof(Camera)).GetComponent<Camera>();
            camera.tag = "MainCamera";
            camera.transform.position = new Vector3(0, 3.2f, -6.7f);
            camera.transform.LookAt(new Vector3(0, 1.05f, 0));
            camera.orthographic = true;
            camera.orthographicSize = 2.12f;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(0.108f, 0.071f, 0.097f);

            Directory.CreateDirectory(Output);
            var contactFrame = replay.ContactFrame;
            var proof = new Proof {
                unity = Application.unityVersion, move = replay.move, revision = replay.revision,
                seed = replay.seed, fps = replay.timing.fps, contactSeconds = replay.timing.contact,
                beforeFrame = contactFrame - 1, contactFrame = contactFrame,
                leftSha256 = Digest(Models + "VariantA.glb"), rightSha256 = Digest(Models + "VariantB.glb")
            };
            if (proof.leftSha256 == proof.rightSha256)
                throw new InvalidOperationException("Place two distinct GLB assets in Assets/Models.");

            stage.Sample((float)proof.beforeFrame / proof.fps);
            proof.leftBefore = ReplayComparison.CountOrbs(stage.leftOrbs);
            proof.rightBefore = ReplayComparison.CountOrbs(stage.rightOrbs);
            Capture(camera, "before");
            stage.Sample((float)proof.contactFrame / proof.fps);
            proof.leftContact = ReplayComparison.CountOrbs(stage.leftOrbs);
            proof.rightContact = ReplayComparison.CountOrbs(stage.rightOrbs);
            Capture(camera, "contact");
            if (proof.leftBefore != replay.BeforeLife || proof.rightBefore != replay.BeforeLife ||
                proof.leftContact != replay.ContactLife || proof.rightContact != replay.ContactLife)
                throw new InvalidOperationException("A visual state disagrees with the recorded event.");

            stage.Sample(0);
            Directory.CreateDirectory("Assets/Scenes");
            EditorSceneManager.SaveScene(scene, "Assets/Scenes/ReplayAssetSwap.unity");
            File.WriteAllText(Path.Combine(Output, "proof.json"), JsonUtility.ToJson(proof, true) + "\n");
            Debug.Log($"HANDOFF PASS: {proof.move}, seed {proof.seed}, frames {proof.beforeFrame}→{proof.contactFrame}, both targets {proof.leftBefore}→{proof.leftContact}.");
        }

        static GameObject LoadPrefab(string path)
        {
            AssetDatabase.ImportAsset(path, ImportAssetOptions.ForceSynchronousImport);
            var model = AssetDatabase.LoadAssetAtPath<GameObject>(path);
            if (model == null) throw new InvalidOperationException($"Unity could not import {path}. Check the GLB export and glTFast package.");
            return model;
        }

        static GameObject[] Stands(ReplayComparison stage, int index, GameObject asset, int count,
            Color accent, Material gold, Material flash)
        {
            var target = stage.targets[index];
            var stand = MaterialFor(index == 0 ? "Copper tile" : "Indigo tile", accent, 0);
            Primitive(PrimitiveType.Cube, "Troop tile", target + Vector3.down * 0.17f, new Vector3(2.55f, 0.32f, 2.25f), stand);
            var mount = new GameObject(asset.name + " mount");
            var model = (GameObject)PrefabUtility.InstantiatePrefab(asset, mount.transform);
            var renderers = model.GetComponentsInChildren<Renderer>();
            if (renderers.Length == 0) throw new InvalidOperationException($"No geometry was imported for {asset.name}.");
            var bounds = renderers[0].bounds;
            foreach (var renderer in renderers) bounds.Encapsulate(renderer.bounds);
            var span = Mathf.Max(bounds.size.y, bounds.size.x, bounds.size.z);
            if (span <= 0.001f || float.IsInfinity(span) || float.IsNaN(span))
                throw new InvalidOperationException($"Invalid mesh bounds for {asset.name}.");
            var scale = 1.8f / span;
            mount.transform.localScale = Vector3.one * scale;
            mount.transform.position = target - scale * new Vector3(bounds.center.x, bounds.min.y, bounds.center.z);

            var orbs = new GameObject[count];
            for (var i = 0; i < orbs.Length; i++)
            {
                var p = target + new Vector3((i - (orbs.Length - 1) / 2f) * 0.36f, 2.12f, -0.47f);
                orbs[i] = Primitive(PrimitiveType.Sphere, $"Life {i + 1}", p, Vector3.one * 0.18f, gold);
            }
            stage.bolts[index] = Primitive(PrimitiveType.Capsule, "Replay bolt", target, new Vector3(0.1f, 0.41f, 0.1f), flash).transform;
            stage.bolts[index].rotation = Quaternion.Euler(90, 0, 0);
            stage.rings[index] = Primitive(PrimitiveType.Cylinder, "Contact pulse", target + Vector3.up * 0.015f, Vector3.one, flash).transform;
            return orbs;
        }

        static GameObject Primitive(PrimitiveType shape, string label, Vector3 at, Vector3 scale, Material material)
        {
            var piece = GameObject.CreatePrimitive(shape);
            piece.name = label;
            piece.transform.position = at;
            piece.transform.localScale = scale;
            piece.GetComponent<Renderer>().sharedMaterial = material;
            return piece;
        }

        static Material MaterialFor(string label, Color color, float emission)
        {
            var path = "Assets/Scenes/" + label.Replace(" ", "-") + ".mat";
            Directory.CreateDirectory("Assets/Scenes");
            var material = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (material == null)
            {
                material = new Material(Shader.Find("Standard"));
                AssetDatabase.CreateAsset(material, path);
            }
            material.color = color;
            material.SetFloat("_Glossiness", 0.18f);
            if (emission > 0f)
            {
                material.EnableKeyword("_EMISSION");
                material.SetColor("_EmissionColor", color * emission);
            }
            EditorUtility.SetDirty(material);
            return material;
        }

        static void Capture(Camera camera, string name)
        {
            const int width = 1440, height = 810;
            var target = RenderTexture.GetTemporary(width, height, 24);
            var image = new Texture2D(width, height, TextureFormat.RGB24, false);
            var prior = RenderTexture.active;
            try
            {
                camera.targetTexture = target;
                camera.Render();
                RenderTexture.active = target;
                image.ReadPixels(new Rect(0, 0, width, height), 0, 0);
                File.WriteAllBytes(Path.Combine(Output, name + ".png"), image.EncodeToPNG());
            }
            finally
            {
                camera.targetTexture = null;
                RenderTexture.active = prior;
                RenderTexture.ReleaseTemporary(target);
                UnityEngine.Object.DestroyImmediate(image);
            }
        }

        static string Digest(string path)
        {
            using var digest = SHA256.Create();
            using var file = File.OpenRead(path);
            return BitConverter.ToString(digest.ComputeHash(file)).Replace("-", "").ToLowerInvariant();
        }
    }
}
