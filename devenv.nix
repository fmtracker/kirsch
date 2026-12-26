{pkgs, ...}: {
  # Bun installs packages and runs the scripts; the built server runs on Node.
  languages.javascript = {
    enable = true;
    package = pkgs.nodejs_26;
    bun.enable = true;
  };
  packages = [pkgs.git];
  env.FEMME_API_URL = "http://127.0.0.1:5882";
  env.PUBLIC_API_URL = "http://127.0.0.1:5882";
  # Playwright's own browsers do not run on NixOS.
  env.CHROMIUM = "${pkgs.chromium}/bin/chromium";
  processes.web.exec = "exec bun run dev";
}
