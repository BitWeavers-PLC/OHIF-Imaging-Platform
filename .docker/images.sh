#!/bin/sh
set -eu

image_name=ohif-axialscope

build_image() {
    docker build --platform linux/amd64 . -t "$image_name:$1" --build-arg PUBLIC_URL=/pacs/viewer/
}

push_image() {
    if [ "${usage_auto:-false}" = true ]; then
        set -- --auto "$@"
    fi
    mise run bitweavers:push-image "$@"
}

case "$1" in
    build)
        tag=$(git rev-parse --short HEAD)
        build_image "$tag"
        printf '\nTo push: mise run images:push --tag %s\n' "$tag"
        ;;
    push)
        push_image "$image_name:$usage_tag"
        ;;
    publish)
        mise run bitweavers:push-image --check-config
        tag=$(git rev-parse --short HEAD)
        build_image "$tag"
        push_image "$image_name:$tag"
        ;;
esac
