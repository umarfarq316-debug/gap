"use strict";

/**
 * @module js-extend.js
 * @description Javascript Native Object extensions
 */

String.prototype.toHash = function () {
    var hash = 0;
    var i, chr;

    if (this.length === 0) {
        return hash;
    }

    for (i = 0; i < this.length; i++) {
        chr = this.charCodeAt(i);
        hash = ((hash << 5) - hash) + chr;
        hash |= 0;
    }

    return hash;
};
