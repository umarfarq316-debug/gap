"use strict";

module.exports = {
    setSnapBoardData: function () {
        var snapboardData = $(".snapboard-conversion").data("gaiaxorderdata");
        window.snapboard_itemData = snapboardData;
        var script = document.createElement("script");
        script.src = $(".snapboard-conversion").data("scriptsrc");
        script.async = true;
        script.type = "text/javascript";
        script.id ="sb-conversion-tracker";
        $("head").append(script);
    }
};
