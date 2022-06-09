"use strict";

module.exports = {
    //Formats the string with the provided arguments substituted for placeholders ({n}).
    formatString: function (str) {
        var argsArray = Array.prototype.slice.call(arguments, 1);
        var placeholders = str.match(/{(.*?)}/g);
        for (var placeholder of placeholders) {
            var index = placeholder.substring(1, placeholder.length - 1);
            if (argsArray[index]) {
                str = str.replace(placeholder, argsArray[index]);
            }
        }
        return str;
    },
};
