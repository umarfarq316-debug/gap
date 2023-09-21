"use strict";

var blogLinkHelper = module.superModule;

var Resource = require("dw/web/Resource");

var months = {
    January: "1月",
    February: "2月",
    March: "3月",
    April: "4月",
    May: "5月",
    June: "6月",
    July: "7月",
    August: "8月",
    September: "9月",
    October: "10月",
    November: "11月",
    December: "12月"
};

var sortingOptions = {
    "Newest": Resource.msg("blog.sortby.newest", "bloglink", null),
    "Oldest": Resource.msg("blog.sortby.oldest", "bloglink", null),
    "Name ascending": Resource.msg("blog.sortby.name-ascending", "bloglink", null),
    "Name descending":Resource.msg("blog.sortby.name-descending", "bloglink", null)
};

blogLinkHelper.translateStaticText = function (prop) {
    var translatedText = sortingOptions[prop];

    if (translatedText == null) {
        Object.keys(months).forEach(function (month) {
            if (prop.indexOf(month) > -1) {
                translatedText = prop.replace(new RegExp(month, "g"), months[month]);
            }
        });
    }

    return translatedText;
};

module.exports = blogLinkHelper;
