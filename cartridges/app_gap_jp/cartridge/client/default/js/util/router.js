"use strict";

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
}

Router.prototype = {
    init: function () {
        var cachedRoutes = this.getRoutes();

        this.current = {
            url: window.location.href
        };

        if (cachedRoutes && cachedRoutes.current.url == this.current.url) {
            this.routes = cachedRoutes.routes;
            this.prev = cachedRoutes.prev;
            this.triggeredEvent = "route:reloaded";
            return;
        }

        var padding = cachedRoutes ? cachedRoutes.padding : window.history.length;
        var history = cachedRoutes ? cachedRoutes.history : [];
        var routeIndex = 0;
        if (!cachedRoutes || (cachedRoutes
            && cachedRoutes.current.url !== window.location.href)) {
            if (window.history.length >= history.length + padding) {
                history.push(this.current);
                this.triggeredEvent = "route:pushed";
                routeIndex = history.length - 1;
            } else {
                routeIndex = history.findIndex(function (h) {
                    return h.url == window.location.href;
                });
                this.triggeredEvent = "route:popped";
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
        window.history.pushState.apply(window.history, arguments);
        if (window.location.href == this.current.url) {
            return;
        }

        this.init();

        window.dispatchEvent(new CustomEvent("route:updated", {
            detail: arguments
        }));

        window.session.pageURL = this.current.url;
        window.session.pageID = (this.current.url || "").toHash();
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
        var router = this;
        window.addEventListener("beforeunload", function () {
            window.dispatchEvent(new CustomEvent("route:change", {}));
        });

        document.addEventListener("readystatechange", function () {
            if (document.readyState === "complete") {
                window.dispatchEvent(new CustomEvent(router.triggeredEvent, {}));
            }
        });
    }
};

module.exports = Router;
