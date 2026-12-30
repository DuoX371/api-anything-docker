#!/bin/sh
# A volume keeps the site files it was first filled with, so bring this image's own files in on every start.
set -e
rm -rf "$HOME/.api-anything/sites"
cp -r /opt/sites "$HOME/.api-anything/sites"
exec "$@"
