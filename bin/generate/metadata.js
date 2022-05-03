#!/usr/bin/env node

/* global __dirname */

const path = require("path");
const process = require("process");
const yargs = require("yargs");
const { Transform } = require("stream");
const Generator = require("yeoman-generator");
const Environment = require("yeoman-environment");
const prompts = require("./metadata.prompts");

class MetadataTransformer extends Transform {
    constructor(props) {
        super({ objectMode: true });
        this.props = props;
    }

    _transform(chunk, _encoding, callback) {
        for (const [pKey, pVal] of Object.entries(this.props)) {
            const regExp = new RegExp("{{" + pKey + "}}", "g");
            if (chunk.relative.match(regExp)) {
                chunk.path = path.join(chunk.base, chunk.relative.replace(regExp, pVal));
            }
        }

        callback(null, chunk);
    }
}

class MetadataGenerator extends Generator {
    constructor(argv) {
        const args = [];
        const options = { env: Environment.createEnv() };
        const features = { customInstallTask: false };
        super(args, options, features);
        this.argv = argv;
    }

    async prompting() {
        try {
            if (this.argv.defaults) {
                this.props = prompts.reduce((o, i) => ({ ...o, [i.name]: i.default }), {});
            } else {
                this.props = await this.prompt(prompts);
            }
        } catch (err) {
            console.error(err);
            process.exit(1);
        }
    }

    writing() {
        this.queueTransformStream(new MetadataTransformer(this.props));
        const source = path.resolve(__dirname, "../../metadata/src/**");
        const destination = path.resolve(__dirname, "../../metadata/", this.props.OUTPUT_NAME);
        this.renderTemplate(source, destination, this.props);
    }
}

const argv = yargs
    .usage("Usage: $0 [options]")
    .option("d", {
        alias: "defaults",
        type: "boolean",
        description: "Use default values",
    })
    .alias("h", "help")
    .help("h")
    .alias("v", "version")
    .version("v").argv;

const metadataGenerator = new MetadataGenerator(argv);
metadataGenerator.run().catch((err) => {
    console.error(err);
    process.exit(1);
});
