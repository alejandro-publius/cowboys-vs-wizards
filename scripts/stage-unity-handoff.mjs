import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

const example = new URL("../examples/unity-asset-handoff/", import.meta.url);
const repo = new URL("../", import.meta.url);

export async function stageUnityHandoff(web) {
  const dest = new URL("unity-handoff/", web);
  await cp(new URL("site/", example), dest, {recursive: true});
  await cp(new URL("assets/fonts/mek-sans/MEKSans-Regular.woff2", repo), new URL("MEKSans-Regular.woff2", dest));
  await cp(new URL("docs/media/showdown-rune-cannon-unity-comparison.mp4", repo), new URL("comparison.mp4", dest));
  const temporary = await mkdtemp(join(tmpdir(), "frontier-asset-handoff-"));
  const root = pathToFileURL(join(temporary, "unity-asset-handoff") + "/");
  const files = ["README.md", "prepare.mjs", "Assets/ReplayEvidence.json", "Assets/Scripts/ReplayComparison.cs", "Assets/Editor/BuildHandoff.cs",
    "Packages/manifest.json", "Packages/packages-lock.json", "ProjectSettings/ProjectVersion.txt", "sample/BrassCampBell.glb", "sample/PROVENANCE.md", "site/receipt.json"];
  try {
    for (const name of files) {
      const path = new URL(name, root);
      await mkdir(new URL("./", path), {recursive: true});
      await cp(new URL(name, example), path);
    }
    await cp(new URL("assets/models/skeleton.glb", repo), new URL("sample/Skeleton.glb", root));
    await cp(new URL("LICENSE", repo), new URL("LICENSE", root));
    const archive = new URL("unity-asset-handoff.tgz", dest);
    const result = spawnSync("tar", ["-czf", fileURLToPath(archive), "-C", temporary, "unity-asset-handoff"],
      {stdio: "inherit", env: {...process.env, COPYFILE_DISABLE: "1"}});
    if (result.status !== 0) throw new Error("Could not archive the Unity sample", {cause: result.error});
    const sha = createHash("sha256").update(await readFile(archive)).digest("hex");
    await writeFile(new URL("SHA256SUMS", dest), `${sha}  unity-asset-handoff.tgz\n`);
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
}
