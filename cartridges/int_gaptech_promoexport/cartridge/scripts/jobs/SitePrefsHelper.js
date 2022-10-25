/**
* Module is a simple wrapper around Site Preferences to handle prefixed site preferences in a multi-brand single site environment
*
* @module cartridge/scripts/util/SitePrefsHelper
*/

'use strict';
var prefix = "";

var setPrefix = function (sitePrefix) {
	if (!empty(sitePrefix)) {
		prefix = sitePrefix;
	}
}

/**
 * Gets site prefix
 *
 */
var getPrefix = function() {
	return prefix;
}

/**
* Returns a potentially prefixed site preference value
*
* @return {Site Preference}
*/
var getPreference = function (sitePreferenceID) {

	var result = dw.system.Site.current.getCustomPreferenceValue(prefix + '-' + sitePreferenceID);
	if (result == null) {
		// fallback to the default pref
		result = dw.system.Site.current.getCustomPreferenceValue(sitePreferenceID);
	}
	return result;

}
/**
* Returns a potentially prefixed with Locale site preference value
*
* @return {Site Preference}
*/
var getLocalePreference = function (sitePreferenceID) {

	var result = dw.system.Site.current.getCustomPreferenceValue(prefix + '-' + locale + '-' + sitePreferenceID);
	if (result == null) {
		// fallback to the default pref
		result = dw.system.Site.current.getCustomPreferenceValue(sitePreferenceID);
	}
	return result;

}

//* @see {@link module:cartridge/scripts/util/SitePrefsHelper~getPreference} */
exports.getPreference = getPreference;
exports.getLocalePreference = getLocalePreference;
exports.setPrefix = setPrefix;
exports.getPrefix = getPrefix;