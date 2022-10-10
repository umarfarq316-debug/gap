"use strict";

/**
 * Gets the value of the given attribute from the given object.
 *
 * @param {Object} obj the extensible object
 * @param {String} attribute attribute name
 * @return {Object} returns value of the attribute or null
 */
function getAttributeValue(obj, attribute) {
    if (!empty(obj.custom) && Object.hasOwnProperty.call(obj.custom, attribute)) {
        return obj.custom[attribute];
    }

    return null;
}

/**
 * Search recursively in object based on keys
 *
 * @param obj {Object}
 * @param key {String} String of several keys separated with dot
 * @return {Object} Object or string in obj
 *
 * Example :
 *      obj = {
 *          "a" : {
 *              "b" : 12
 *          }
 *      }
 *      key = "a.b"
 *      return 12
 */
function safeGet(obj, key) {
    function safeGetRec(_obj, _keys) {
        if (!_keys || _keys.length == 0 || !_obj) {
            return typeof _obj == "function" ? _obj() : _obj;
        } else {
            if (_keys[0] in _obj) {
                var parent = _obj;
                _obj = _obj[_keys[0]];
            } else {
                return undefined;
            }
            return safeGetRec(
                typeof _obj == "function" ? _obj.call(parent) : _obj, _keys.slice(1)
            );
        }
    }

    if (!obj || !key) {
        return undefined;
    }

    var keys = key.split(/[.[]()]+/i);
    keys = keys.filter(function (_key) {
        return _key.length > 0 ;
    });
    return safeGetRec(obj, keys);
}

/**
 * Deep copies all all object properties from source to target
 *
 * @param {Object} target The target object which should be extended
 * @param {Object} source The object for extension
 * @return {Object}
 */
function extend(target, source) {
    var _source;

    if (!target) {
        return source;
    }

    for (var i = 1; i < arguments.length; i++) {
        _source = arguments[i];
        for (var prop in _source) {
            // recurse for non-API objects
            if (_source[prop] && "object" === typeof _source[prop] && !_source[prop].class) {
                target[prop] = this.extend(target[prop], _source[prop]);
            } else {
                target[prop] = _source[prop];
            }
        }
    }

    return target;
}

module.exports = Object.assign((module.superModule || {}), {
    getAttributeValue: getAttributeValue,
    safeGet: safeGet,
    extend: extend
});
