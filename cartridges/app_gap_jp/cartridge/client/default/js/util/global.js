"use strict";

require("./js-extend");
var Router = require("./router");
var ClickStream = require("./clickStream");
var Session = require("./session");

window.session = new Session() || {};
window.session.clickStream = window.session.clickStream || new ClickStream();
window.router = new Router() || {};
