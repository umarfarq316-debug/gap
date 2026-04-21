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
    }
 }
