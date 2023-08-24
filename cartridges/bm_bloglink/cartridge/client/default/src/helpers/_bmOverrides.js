
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
 * @description Fix Grapes.js conflict with SFCC BM prototype.js scripts
 * @FIXME Can be removed when SFCC prototype.js will be updated to version 1.7.3
 **/

// eslint-disable-next-line no-extend-native
Array.prototype.filter = function (iterator, context) {
    const results = [];

    this.each(function (value, index) {
        if (iterator.call(context, value, index, this)) {
            results.push(value);
        }
    }, this);

    return results;
};
