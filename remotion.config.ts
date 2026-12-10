import { Config } from "@remotion/cli/config";

Config.setEntryPoint("video/src/index.ts");
Config.setPublicDir("video/public");
Config.setBrowserExecutable("/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell");
Config.setVideoImageFormat("jpeg");
Config.setConcurrency(4);
