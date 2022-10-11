"use strict";

var loaderContents = require("./loaderContents");

function SkeletonLoader(skeletonType) {
    this.type = skeletonType;
    this.loaderContent = loaderContents[skeletonType];
    return function (target) {
        this.target = target;
        return this;
    }.bind(this);
}

SkeletonLoader.prototype.start = function () {
    this.target.empty().removeClass("d-none").show();
    $(this.loaderContent).addClass("is-loading").appendTo(this.target);
};

SkeletonLoader.prototype.stop = function () {
    this.target.find(".is-loading").remove();
};

Object.defineProperty(SkeletonLoader, "SEARCH_SUGGESTION", {
    get: function () { return "SearchSuggestion"; }
});

Object.defineProperty(SkeletonLoader, "STORE_LOCATOR", {
    get: function () { return "StoreLocator"; }
});

module.exports = SkeletonLoader;
