/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
 * @function
 * @description String will be automatically entity-encoded by the browser.
 * @param {string} encodedString - Encoded string
 * @returns {string} Decoded string
 */
function decodeEntities(encodedString) {
    const textArea = document.createElement('textarea');
    textArea.innerHTML = encodedString;
    return textArea.value;
}

/**
 * @function
 * @description Get global resources.
 * @returns {Object} Global resources from page source.
 */
export function getGlobalResources() {
    const encodedString = document.getElementById('jsResourcesGlobal').innerText;
    return JSON.parse(decodeEntities(encodedString));
}

/**
 * @function
 * @description Get global urls.
 * @returns {Object} Global urls from page source.
 */
export function getGlobalUrls() {
    return JSON.parse(document.getElementById('jsUrlsGlobal').innerText);
}

/**
 * @function
 * @description Get global settings.
 * @returns {Object} Global settings from page source.
 */
export function getGlobalSettings() {
    return JSON.parse(document.getElementById('jsGlobalSettings').innerText);
}

/**
 * @function
 * @description Get Generated CSRF token
 * @returns {Object} Token name and value
 */
export function getCsrfToken() {
    const token = document.getElementById('jsCsrfToken');
    let result = {};

    if (token) {
        result = {
            [token.name]: token.value
        };
    }

    return result;
}

export function getEditorStylesheet() {
    const stylesheet = document.querySelector('[name="editor_stylesheet"]');
    return stylesheet.value;
}

/**
 * @function
 * @description GET request
 * @param {string} url - URL entry point the request will go to
 * @param {Object} params - Form Data passed to controller
 * @param {boolean} origin - Hostname passed to the function
 * @returns {Promise} Promise of the AJAX request
 */
export async function getRequest(url, params, origin = true) {
    const requestUrl = origin ? new URL(url, window.location.origin) : new URL(url);
    const requestParams = {
        ...params,
        ...getCsrfToken()
    };

    requestUrl.search = new URLSearchParams(requestParams).toString();

    try {
        const response = await fetch(requestUrl);
        const data = await response.json();
        return data;
    } catch (error) {
        return {
            success: false,
            message: error.toString()
        };
    }
}

/**
 * @function
 * @description Fetch request
 * @param {string} method - HTTP method for request POST|PUT|DELETE
 * @param {string} url - URL entry point the request will go to
 * @param {Object} params - Form Data passed to controller
 * @param {Object} payload - body content
 * @param {Object} headers - Headers object
 * @param {boolean} origin - Hostname passed to the function
 * @returns {Promise} Promise of the AJAX request
 */
export async function fetchRequest(
    method,
    url,
    params,
    payload,
    headers = {
        'Content-Type': 'application/x-www-form-urlencoded'
    },
    origin = true
) {
    const data = {
        ...params,
        payload,
        ...getCsrfToken()
    };

    const requestUrl = origin ? new URL(url, window.location.origin) : new URL(url);
    const requestParams = {
        ...params,
        ...getCsrfToken()
    };

    requestUrl.search = new URLSearchParams(requestParams).toString();
    /* eslint-disable */
    const requestOptions = {
        method: method,
        body: headers['Content-Type'] === "multipart/form-data" ? data.payload : JSON.stringify(data.payload)
    };

    if (headers['Content-Type'] !== "multipart/form-data") {
        requestOptions.headers = {
            ...headers
        }
    }

    try {
        const response = await fetch(requestUrl, requestOptions);
        const data = await response.json();
        return data
    } catch (error) {
        return {
            success: false,
            message: error.toString()
        };
    }
}
