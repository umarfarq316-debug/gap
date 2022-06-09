"use strict";

module.exports = {
    buildUrl: function (args) {
        var URLUtils = require("dw/web/URLUtils");
        var url = "";
        if (!empty(args.type)) {
            var id = args.id;

            switch (args.type) {
                case "Page":
                    url = URLUtils.url("Page-Show", "cid", id).toString();
                    break;
                case "Category":
                    url = URLUtils.url("Search-Show", "cgid", id).toString();
                    break;
                case "Product":
                    url = URLUtils.url("Product-Show", "pid", id).toString();
                    break;
                case "External":
                    url = args.id;
                    break;
                default:
                    url = URLUtils.url(id).toString();
                    break;
            }
        }

        return url;
    }
};
