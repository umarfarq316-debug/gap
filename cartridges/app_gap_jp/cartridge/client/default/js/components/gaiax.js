"use strict";

module.exports = {
    setSnapBoardData: function () {
        var snapboardData = $(".snapboard-conversion").data("gaiaxorderdata");
        window.snapboard_itemData = snapboardData;
        var script = document.createElement("script");
        script.src = $(".snapboard-conversion").data("scriptsrc");
        $("head").append(script);
    }
};
