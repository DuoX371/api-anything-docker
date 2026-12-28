#!/bin/sh
# Docker blocks the sandbox Chrome builds for itself, so run the container locked down instead (see README).
exec chromium --no-sandbox "$@"
