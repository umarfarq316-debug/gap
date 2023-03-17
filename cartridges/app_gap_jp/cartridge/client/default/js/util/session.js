"use strict";

require("./js-extend");
var Router = require("./router");
var ClickStream = require("./clickStream");

var cache = window.sessionStorage || {};

/**
 * Parse a JSON string into an object.
 *
 * @param {string} jsonString The JSON string to parse.
 * @returns {object} The parsed object.
 */
function parseJSON() {
    try {
        return JSON.parse.apply(JSON, arguments);
    } catch (error) {
        return arguments[0];
    }
}

/**
 * @class CurrentSession
 * @description
 *
 * This class is used to store the current page information.
 *
 * @property {string} pageURL - The current page URL.
 * @property {string} pageID - The current page ID.
 * @property {ClickStream} clickStream - The current click stream.
 */
function CurrentSession() {
    this.pageURL = decodeURI(window.location.href);
    this.pageID = (this.pageURL || "").toHash();
    this.clickStream = new ClickStream().current;
}

CurrentSession.prototype = {
    get: function () {
        var data = parseJSON(cache.getItem(this.pageID)) || {};
        return arguments.length ? data[arguments[0]] : data;
    },

    set: function () {
        var data = this.get() || {};
        for (var i = 0; i < arguments.length; i += 2) {
            data[arguments[i]] = arguments[i + 1];
        }

        cache.setItem(this.pageID, JSON.stringify(data));
    },
};

/**
 * @class Session
 * @classdesc A session is a collection of all the data that is collected during browser session
 * @param {string} sessionID - The ID of the session.
 * @param {CurrentSession} current - The current session.
 */
function Session() {
    this.sessionID = this.prop("sessionID") || (new Date()).getTime().toString();
    this.current = new CurrentSession();
    this.prop("sessionID", this.sessionID);
}

Session.prototype = {
    getCurrent: function () {
        return this.current;
    },

    prop: function () {
        if (arguments.length > 1) {
            cache.setItem(arguments[0], arguments[1]);
            return arguments[1];
        }

        return cache.getItem(arguments[0]);
    },

    remove: function () {
        cache.removeItem(arguments[0]);
    },

    isMobile: function () {
        return (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Windows Phone/i).test(navigator.userAgent);
    },
};

window.session = new Session() || {};
window.session.clickStream = window.session.clickStream || new ClickStream();
window.router = new Router() || {};
