"use strict";

// TODO: wire minTermLength to cartridges/app_gap_jp/cartridge/client/default/js/components/search.js
// minTermLength value here should be the same as minChars at line # 5 in search.js
// should also be in sync with BM > Merchant Tools >  Search >  Search Indexes > Language Options
// default is set to 1 but can be edited upto a value of 5 as in BM

var Site = require("dw/system/Site");

module.exports = {
    maxOrderQty: 10,
    defaultPageSize: Site.current.preferences.custom.defaultPageSize,
    plpBackButtonOn: true,
    plpBackButtonLimit: 10,
    minTermLength: 1,
    imageSize: "hi-res",
    maxSuggestions: 5,
    maxProductSuggestions: 7,
    maxProductSuggestionsForDesktop: 6,
    maxProductSuggestionsForMobile: 4
};
