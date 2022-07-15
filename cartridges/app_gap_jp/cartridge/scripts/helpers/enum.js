"use strict";

module.exports = {
    PromotionCountdownEventType: {
        None: "0",
        UntilCampaignStarts: "1",
        UntilCampaignEnds: "2",
        FromCampaignStartsToEnds : "3"
    },
    SearchFilters : {
        color: {
            id: /color/gi,
            name: "Color",
            model: "*/cartridge/models/search/attributeRefinementValue/color"
        },
        size: {
            id: "size",
            name: "Size",
            model: "*/cartridge/models/search/attributeRefinementValue/size"
        }
    },
    Order: {
        INVALID_ORDER_NUMBER: 0
    }
};
