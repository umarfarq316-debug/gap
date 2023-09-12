"use strict";

var Site = require("dw/system/Site");
var CustomObjectMgr = require("dw/object/CustomObjectMgr");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

function setSortingRuleOpt(params) {
    var isKeywordSortingEnabled = Site.getCurrent().getCustomPreferenceValue("KeywordSortingEnable");
    if (isKeywordSortingEnabled) {
        var keywordSortingConfigObj = CustomObjectMgr.getCustomObject("keywordGroupSortingConfigure", "sortID");
        var keywordSortingConfig;
        if (keywordSortingConfigObj) {
            keywordSortingConfig = keywordSortingConfigObj.custom? keywordSortingConfigObj.custom.KeywordSortConfigJSON : {};
        }
        var brand = BrandHelper.getActiveBrandId();
        var sortConfig = keywordSortingConfig ? JSONHelper.parse(keywordSortingConfig)[brand] : null;
        var phrase = params;
        var sortId;
        if (sortConfig) {
            var keywordList = Object.entries(sortConfig);
            for (let i=0; i < keywordList.length; i++) {
                var list = keywordList[i];
                if (list[0] == phrase) {
                    sortId = list[1];
                    break;
                }
            }
        }
        return sortId;
    }
}

exports.setSortingRuleOpt = setSortingRuleOpt; 
