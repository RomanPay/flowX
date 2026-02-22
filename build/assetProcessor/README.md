# Asset Processor
This directory contains a tool for asset processing and bundling, primarily intended to automate spritesheet generation and sound compression.

When run, it will recursively gather assets at `/src/assets/sources`, generate processed assets in `/src/assets/dist`, and emit .ts bundles for Pixi at `/src/assets/`. 

## Installation
Before usage, please create a `.env` file here with paths to the following binaries:
```
TEXTURE_PACKER_PATH=""
PNG_QUANT_PATH=""
FFMPEG_PATH=""
```

## Usage
Each directory will be scanned for the `index.mjs` config file, which describes how assets within should be processed. The config file is a JS module that should export a default object with pipe names and their configs. For example, the following file will pack all graphics into a single spritesheet:
```
export default {
    'texture-packer': {},
}
```

Pipes can be chained together to achieve complex results. For example, the following config can be used to pack sprites in a directory to a single PNG atlas which then can be compressed:
```
export default {
    'texture-packer': {},
    'quantize': {
        quality: 30,
    }
}
```

## Available Pipes
### texture-packer
Packs all graphical assets into a single spritesheet.

| Param Name | Type | Default Value | Description |
|----------------|-----------|--------|---|
| template | string | default_packer_template.tps | TPS file which will be used as a template. |

### quantize
Compresses PNG assets by reducing their color palette via Pngquant.

| Param Name | Type | Default Value | Description |
|----------------|-----------|--------|---|
| quality | number, 0-100 |  | Relative quality the result PNG will have |

### ffmpeg
Converts and compresses audio files.

| Param Name | Type | Default Value | Description |
|----------------|-----------|--------|---|
| format | string |  | Result file extension |
| codec | string |  | Codec used to generate the result |
| bitrate | number (k) |  | Result bitrate |
| trimEnd | number (secs) |  | Result duration |

### metadata
This pipe injects custom data into an asset. It has a flexible config, and all keys and values will be injected into the final asset.

| Param Name        | Type | Default Value | Description |
|----------------|-----------|--------|---|
| loadParser | string |  | How should this asset be treated by Pixi? |
| bundle | string |  | Which bundle does this asset belong to? |
| volume | number, 0-1 |  | (Audio only) How loud is this sound? |
| persist | bool |  | (Audio only) Should this sound persist through the Audio Context state changes? |
| loop | bool |  | (Audio only) Should this sound loop? |