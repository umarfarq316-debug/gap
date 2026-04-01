"use strcict";

module.exports = {
    setCookie: function (cookieName, cookieValue, days, path = '/') {
        let expires = '';
        if (days) {
            let date = new Date();
            date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000)); // Convert days to milliseconds
            expires = `; expires=${date.toUTCString()}`;
        }
        let cookieParts = [
            `${cookieName}=${encodeURIComponent(cookieValue)}`, expires, `; path=${path}`,
        ];
        document.cookie = cookieParts.join('');
    },

    getCookie: function (cookieName) {
        var name = cookieName + '=';
        var decodedCookie = decodeURIComponent(document.cookie);
        var cookieArray = decodedCookie.split(';');
        for (var i = 0; i < cookieArray.length; i++) {
            var cookieItem = cookieArray[i];
            while (cookieItem.charAt(0) === ' ') {
                cookieItem = cookieItem.substring(1);
            }
            if (cookieItem.indexOf(name) === 0) {
                return cookieItem.substring(name.length, cookieItem.length);
            }
        }
        return '';
    },

    deleteCookie : function(name) {
        document.cookie = name + '=; Max-Age=0; path=/;';
    },
    /**
     * appends params to a url
     * @param {string} url - Original url
     * @param {Object} params - Parameters to append
     * @returns {string} result url with appended parameters
     */
    appendToUrl : function(url, params) {
        var newUrl = url;
        newUrl += (newUrl.indexOf("?") !== -1 ? "&" : "?") + Object.keys(params).map(function (key) {
            return key + "=" + encodeURIComponent(params[key]);
        }).join("&");

        return newUrl;
    },

    //converts compact ISO-like format date to yyyy/mm/dd format
    formatISOLikeDateToJPDate: function(expiryDateStr) {
        var d = new Date(
            expiryDateStr.replace(
                /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})Z/,
                '$1-$2-$3T$4:$5:00Z'
            )
        );
        return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    }
 }
