
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

const Resource = {};

/**
 * @function
 * @description Get resource
 * @param {string} key - resource bundle message key
 * @param {string} bundleName - base bundle name, if null, root bundle name is used
 * @param {string} defaultMessage - default message to return if no message corresponding to the key is found
 * @returns {string|undefined} Returns the message from the properties resource bundle
 */
function msg(key, bundleName, defaultMessage = null) {
    if (!key) {
        return undefined;
    }

    const resources = JSON.parse(document.getElementById('jsResourcesGlobal').innerText);
    const message = !bundleName ? resources[key] : resources[bundleName][key];

    return message || defaultMessage;
}

Resource.msg = msg;

export default Resource;
