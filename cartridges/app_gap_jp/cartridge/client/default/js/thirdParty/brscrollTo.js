function initializeEvents() {
    var wcdJlCid;
    if (window.location.href.indexOf("scrollTo") > -1) {
        var getQueryString = function (field, url) {
            var href = url ? url : window.location.href;
            var reg = new RegExp("[?&]" + field + "=([^&#]*)", "i");
            var string = reg.exec(href);
            return string ? string[1] : null;
        };
        wcdJlCid = getQueryString("scrollTo");
    }
    if (wcdJlCid != null || wcdJlCid != undefined) {
        $("html, body").animate({
            scrollTop: $("." + wcdJlCid).offset().top - 130
        }, 1000);
    }
}

function wcdScrollToCid(selectedCid) {
    var wcdJlCid = selectedCid;
    $("html, body").animate({
        scrollTop: $("." + wcdJlCid).offset().top - 130
    }, 1000);
}

exports.init = function () {
    initializeEvents();
};

// END Sitewide Jumplink Method
