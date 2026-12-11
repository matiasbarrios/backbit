# BackBit  
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

Minimalist backup tool for mirroring a source folder to its destination. Compares files by size and modified time.

Inspired by *Syncronize It!*, the only Windows app I kept missing after moving to macOS.

<img src="resources/screenshot-1-select-folders.png" alt="Select Folders" width="830">
<img src="resources/screenshot-2-backup.png" alt="Select Folders" width="830">

## Features

- Cross-platform (Windows, macOS, Linux)
- Tiny native app built with [tinyjs](https://tinyjs.app) (~13 MB)
- Preview changes before running
- Compare files by size and modified time
- Show progress and completion status

## Download
Grab the latest release for your OS from the [Releases](../../releases) page.

## Usage

1. Open BackBit
2. Select source and destination folders
3. Review the list of changes
4. Click **Run** to sync destination with source

## Development

### Install

Install [tinyjs](https://tinyjs.app) first, then:

```bash
$ npm install
```

### Run in dev mode

```bash
$ npm run tinyjs-dev
```

### Generating testing folders

```bash
$ npm run tests:many
```

### Build

Run the app as it ships, for this machine:

```bash
$ npm run tinyjs-build
```

Installers (each in `out/`):

```bash
# macOS: signed and notarized DMGs, Apple Silicon and Intel
$ npm run build-mac

# Windows and Linux, built on GitHub Actions and downloaded
$ npm run build-windows-in-github
$ npm run build-linux-in-github

# All of the above at once, from a Mac
$ npm run build-all-in-mac
```

On Windows or Linux themselves: `npm run tinyjs-build`, then `npm run build-windows` (needs Inno Setup 6) or `npm run build-linux` (needs `dpkg-deb`).

### Release

Bump `version` in both `package.json` and `tinyjs.json`, run `npm run build-all-in-mac`, then:

```bash
$ npm run release
```

It creates a draft GitHub release `v<version>` with every installer in `out/`. Publish it from GitHub.

## License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE](LICENSE) file for details.

### GPL v3 Summary

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.
