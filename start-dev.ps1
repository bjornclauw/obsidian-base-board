# Root entry point for the Electron app dev runner.
#
# The real script lives with the app (apps/electron-app/start-dev.ps1) and
# uses proper PowerShell background jobs with logging; it writes dev logs to
# the repo-root logs/ directory. Delegate to it instead of duplicating logic.
& (Join-Path $PSScriptRoot "apps\electron-app\start-dev.ps1")