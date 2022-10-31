"use strict";

var Logger = require("dw/system/Logger").getLogger("JSONParser");
var Resource = require("dw/web/Resource");

module.exports = {
    parse: function (str) {
        try {
            return JSON.parse(str);
        } catch (error) {
            Logger.error(Resource.msgf("error.json.parse", "common", "Error parsing JSON: {0}", error.message));
            return {};
        }
    },
    stringify: function (obj) {
        try {
            return JSON.stringify(obj);
        } catch (error) {
            Logger.error(Resource.msgf("error.json.stringify", "common", "Error stringifying JSON: {0}", error.message));
            return "{}";
        }
    }
};
