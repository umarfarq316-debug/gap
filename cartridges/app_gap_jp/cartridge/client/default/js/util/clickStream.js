"use strcict";

var cache = window.sessionStorage || {};


/**
 * @class SessionClickStream
 * @classdesc A class that represents a click stream for a session.
 * @property {string} sessionID - The session ID.
 * @property {Array} clicks - An array of click objects.
 */
function SessionClickStream() {
    this.sessionID = cache.getItem("sessionID") || "";
    this.clicks = [];
}

SessionClickStream.prototype = {
    get: function () {
        try {
            var stream = cache.getItem("clickStream");
            return stream ? JSON.parse(stream) : {};
        } catch (error) {
            return {};
        }
    },

    save: function () {
        var pageURL = this.pageURL || decodeURI(window.location.href);
        var cacheKey = this.pageID || pageURL.toHash();
        var stream = this.get() || {};
        var curretStream = stream[cacheKey];

        if (!curretStream) {
            curretStream = {
                pageID: cacheKey,
                pageURL: pageURL
            };
        }

        curretStream.clicks = this.clicks || [];
        stream[cacheKey] = curretStream;

        cache.setItem("clickStream", JSON.stringify(stream));
    }
};


/**
 * @constructor CurrentClickStream
 * @param {string} pageURL - The URL of the current page.
 * @param {string} pageID - The hash of the current page URL.
 * @param {array} clicks - The array of clicks on the current page.
 */
function CurrentClickStream(obj) {
    this.pageURL = obj ? obj.pageURL : decodeURI(window.location.href);
    this.pageID = obj ? obj.pageID : (this.pageURL || "").toHash();
    this.clicks = obj ? obj.clicks : this.getClicks();
    this.save();
}

CurrentClickStream.prototype = Object.create(SessionClickStream.prototype);
CurrentClickStream.prototype.constructor = CurrentClickStream;

CurrentClickStream.prototype.getClicks = function () {
    var cachedClickStream = this.get();
    var currentClickStream = cachedClickStream[this.pageID] || {};

    return currentClickStream.clicks || [];
};

/**
 * @function
 * @description Add click to click stream
 * @param {Object} click - click object
 */
CurrentClickStream.prototype.addClick = function (click) {
    var url = click.url || "";
    var id = click.id || url.toHash();

    var index = this.getIndex(id);

    if (index === -1) {
        var name = click.name || "";
        var selector = click.selector;
        var count = click.count || 1;
        var page = click.page || "";
        var action = click.action || "";
        var clickObj = {
            id: id,
            name: name,
            selector: selector,
            url: url,
            page: page,
            action: action,
            count: count
        };

        this.clicks.push(clickObj);
    } else {
        this.clicks[index].count++;
    }

    this.save();
};

CurrentClickStream.prototype.first = function () {
    return this.clicks[0];
};

CurrentClickStream.prototype.last = function () {
    return this.clicks[this.clicks.length - 1];
};

CurrentClickStream.prototype.getClickByID = function (id) {
    var clicks = this.clicks;
    var click = {};
    for (var i = 0; i < clicks.length; i++) {
        if (clicks[i].id === id) {
            click = clicks[i];
            break;
        }
    }

    return click;
};

CurrentClickStream.prototype.next = function () {
    var clicks = this.clicks;
    if (clicks.length == 0) {
        return null;
    }

    var click = clicks[this.currentIndex];
    this.currentIndex++;

    return click;
};

CurrentClickStream.prototype.hasNext =function () {
    return this.currentIndex < this.clicks.length;
};

CurrentClickStream.prototype.getIndex =function (id) {
    var clicks = this.clicks;
    var index = -1;
    for (var i = 0; i < clicks.length; i++) {
        if (clicks[i].id === id) {
            index = i;
            break;
        }
    }

    return index;
};

CurrentClickStream.prototype.remove =function (id) {
    var index = this.getIndex(id);
    if (index >= 0) {
        this.clicks.splice(index, 1);
    }

    this.save();
};

CurrentClickStream.prototype.clear =function () {
    this.clicks.splice(0, this.clicks.length);
    this.save();
};

CurrentClickStream.prototype.size =function () {
    return this.clicks.length;
};

CurrentClickStream.prototype.processClicks = function (callback) {
    try {
        var clicks = this.clicks;
        var processing = window.session.prop("clickProcessing") || false;

        if (!processing) {
            document.dispatchEvent(new CustomEvent("clickStream:processing"));
            window.session.prop("clickProcessing", true);
        }

        if (clicks.length > 0) {
            for (var click of clicks) {
                callback(click);
                click.count--;

                clicks = clicks.filter(function (cl) {
                    return cl.count > 0;
                });
            }
        }

        if (clicks.length == 0) {
            window.session.remove("clickProcessing");
            document.dispatchEvent(new CustomEvent("clickStream:processed"));
        }
    } catch (error) {
        window.session.remove("clickProcessing");
        document.dispatchEvent(new CustomEvent("clickStream:processFailed", { detail: error }));
    }
};


/**
 * @class ClickStream
 * @classdesc This class is used to store all the clickstreams
 * @constructor
 */
function ClickStream() {
    this.current = this.getCurrent();
    this.allClickStreams = this.getAllClickStream();
}

ClickStream.prototype = Object.create(SessionClickStream.prototype);
ClickStream.prototype.constructor = SessionClickStream;

ClickStream.prototype.getCurrent = function () {
    return new CurrentClickStream();
};

ClickStream.prototype.getAllClickStream = function () {
    var cachedClickStream = this.get();
    return Object.keys(cachedClickStream).map(function (id) {
        return new CurrentClickStream(cachedClickStream[id]);
    });
};

module.exports = ClickStream;
