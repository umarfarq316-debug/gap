#!/usr/bin/env node

/* global __dirname */

const path = require("path");
const shell = require("shelljs");

shell.cp("-r",
    path.resolve(__dirname, "../../node_modules/font-awesome/fonts"),
    path.resolve(__dirname, "../../cartridges/app_storefront_base/cartridge/static/default")
);

shell.cp(
    "-r",
    path.resolve(__dirname, "../../node_modules/flag-icons/flags"),
    path.resolve(__dirname, "../../cartridges/app_storefront_base/cartridge/static/default/fonts")
);
