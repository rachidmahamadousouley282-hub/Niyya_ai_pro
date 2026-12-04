"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");

async function findMainActivities(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const matches = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      matches.push(...await findMainActivities(fullPath));
    } else if (entry.isFile() && entry.name === "MainActivity.java") {
      matches.push(fullPath);
    }
  }
  return matches;
}

async function registerUnityAdsPlugin(projectDirectory = process.env.ANDROID_PROJECT_DIR || "android") {
  const javaRoot = path.resolve(projectDirectory, "app/src/main/java");
  const activities = await findMainActivities(javaRoot);
  if (activities.length !== 1) {
    throw new Error(`Expected exactly one Android MainActivity.java, found ${activities.length}.`);
  }

  const file = activities[0];
  let source = await fs.readFile(file, "utf8");
  if (!/extends\s+BridgeActivity/.test(source)) {
    throw new Error("Generated MainActivity does not extend Capacitor BridgeActivity.");
  }

  if (!source.includes("import android.os.Bundle;")) {
    source = source.replace(/(package\s+[\w.]+;\s*)/, "$1\nimport android.os.Bundle;");
  }
  if (!source.includes("import com.charitai.unityads.UnityAdsPlugin;")) {
    source = source.replace(/(import com\.getcapacitor\.BridgeActivity;)/, "$1\nimport com.charitai.unityads.UnityAdsPlugin;");
  }

  if (!source.includes("registerPlugin(UnityAdsPlugin.class)")) {
    const onCreate = /(@Override\s+public\s+void\s+onCreate\s*\(\s*Bundle\s+savedInstanceState\s*\)\s*\{)/;
    if (onCreate.test(source)) {
      source = source.replace(onCreate, "$1\n        registerPlugin(UnityAdsPlugin.class);");
    } else {
      const classOpen = /(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)/;
      if (!classOpen.test(source)) {
        throw new Error("Could not find the generated MainActivity class body.");
      }
      source = source.replace(classOpen, "$1\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(UnityAdsPlugin.class);\n        super.onCreate(savedInstanceState);\n    }");
    }
  }

  await fs.writeFile(file, source);
  console.log("UnityAdsPlugin registered in " + path.relative(process.cwd(), file));
}

registerUnityAdsPlugin(process.argv[2]).catch(error => {
  console.error("Android Unity Ads plugin registration failed:", error.message);
  process.exitCode = 1;
});
