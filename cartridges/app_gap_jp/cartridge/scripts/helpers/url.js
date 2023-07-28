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
    },

    /**
     * @method parseQuery
     * @description Parse the query string of a url
     * @param {String | URL} url
     * @returns {Object}
     */
    parseQuery: function (url) {
        var URL = require("dw/web/URL");
        var query = {};
        var urlString = url instanceof URL ? url.toString() : url;
        var urlChunks = urlString.split("?");
        var queryString = urlChunks[urlChunks.length - 1];
        var pairs = (queryString[0] === "?" ? queryString.substr(1) : queryString).split("&");

        for (var pair of pairs) {
            var qVar = pair.split("=");
            query[decodeURIComponent(qVar[0])] = decodeURIComponent(qVar[1] || "");
        }

        return query;
    },

    /**
     * @method getQueryParams
     * @description Build a query string (URIdecoded) from an object
     * @param {String | URL} url
     * @returns {string}
     */
    getQueryParams: function (url) {
        var query = this.parseQuery(url);
        var params = [];

        for (var key in query) {
            params.push(key + "=" + query[key]);
        }

        return params.join("&");
    },

    /**
     * @method getQueryVal
     * @description returns the value of a query param from the url
     * @param {URL | String} url
     * @param {String} key
     * @returns {String}
     */
    getQueryVal:  function (url, key) {
        var query = this.parseQuery(url);
        return query[key];
    },

    /**
     * Returns url string with the given params appended as querystring
     * @param {String} url
     * @param {Object} params
     * @returns {String}
     */
    appendParams: function (url, params) {
        if (!empty(params)) {
            Object.keys(params).forEach(function (key) {
                url += url.indexOf("?") === -1 ? "?" : "&";
                url += key + "=" + encodeURIComponent(params[key]);
            });
        }

        return url;
    },

    /**
     * @param {string} url
     * @returns {string}
     */
    toHttps: function (url) {
        if (url && url.indexOf("http://") === 0) {
            url.replace("http://", "https://");
        }

        url = url.indexOf("https") != -1 ? url : ("https://" + (url || ""));

        return url;
    }
};
