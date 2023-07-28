"use strict";

var ClickStream = require("./clickStream");
var Session = require("./session");
var cache = window.sessionStorage || {};

/**
 * Router constructor
 * @constructor
 */
function Router() {
    this.routes = {};
    this.current = {};
    this.prev = {};
    this.init();
    this.initEvents();

    // Fix encoded URI
    this.replace({ url: this.current.url });
}

Router.prototype = {
    init: function () {
        var cachedRoutes = this.getRoutes();

        this.current = {
            url: decodeURI(window.location.href)
        };

        if (cachedRoutes && cachedRoutes.current.url == this.current.url) {
            this.routes = cachedRoutes.routes;
            this.prev = cachedRoutes.prev;
            this.routeStatus = "route:reloaded";
            return;
        }

        var padding = cachedRoutes ? cachedRoutes.padding : window.history.length;
        var history = cachedRoutes ? cachedRoutes.history : [];
        var routeIndex = history.findIndex(function (h) {
            return h.url == decodeURI(window.location.href);
        });

        if (!cachedRoutes || (cachedRoutes
            && cachedRoutes.current.url !== decodeURI(window.location.href))) {
            if (routeIndex < 0 || window.history.length >= history.length + padding) {
                history.push(this.current);
                this.routeStatus = "route:pushed";
                routeIndex = history.length - 1;
            } else {
                this.routeStatus = "route:popped";
            }
        }

        this.prev = history.length > 1 ? history[routeIndex - 1] : {};

        this.routes = {
            current: this.current,
            prev: this.prev,
            history: history,
            padding: padding,
            routeIndex: routeIndex
        };

        this.save();
    },

    getRoutes: function () {
        var routes = cache.getItem("routes");
        try {
            return JSON.parse(routes);
        } catch (error) {
            return {};
        }
    },

    save: function () {
        cache.setItem("routes", JSON.stringify(this.routes));
    },

    update: function () {
        var props = this.getStateProps(arguments);

        window.history.pushState.apply(window.history, props);
        if (decodeURI(window.location.href) == this.current.url) {
            return;
        }

        this.init();

        window.dispatchEvent(new CustomEvent("route:updated", {
            detail: arguments
        }));

        window.session = new Session() || {};
        window.session.clickStream = new ClickStream();
    },

    replace: function () {
        var props = this.getStateProps(arguments);

        window.history.replaceState.apply(window.history, props);

        window.dispatchEvent(new CustomEvent("route:replaced", {
            detail: arguments
        }));
    },

    getStateProps: function (args) {
        if (args.length === 1 && typeof args[0] === "object") {
            var state = args[0].state || {};
            var title = args[0].title || "";
            var url = args[0].url || "";

            return [state, title, decodeURI(url)];
        }

        return args;
    },

    route: function () {
        var href = this.prev.url;
        if (arguments.length) {
            href = arguments[0];
        }

        window.location = href;
    },

    goTo: function () {
        var index = (this.routes.history.length - 1) + arguments[0];
        if (index < 0) {
            index = 0;
        }
        this.routes.current = this.routes.history[index];
        this.routes.history = this.routes.history.slice(0, index + 1);
        this.save();
        this.route();
    },

    initEvents: function () {
        window.addEventListener("beforeunload", function () {
            window.dispatchEvent(new CustomEvent("route:change", {}));
        });

        var pushEvents = function () {
            if (document.readyState === "complete") {
                window.dispatchEvent(new CustomEvent("route:complete", {}));
            }
        };

        document.onreadystatechange = pushEvents;
    }
};

module.exports = Router;
