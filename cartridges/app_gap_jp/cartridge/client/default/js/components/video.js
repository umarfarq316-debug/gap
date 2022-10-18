"use strict";

var Vimeo = require("@vimeo/player");
var TYPE_YOUTUBE = "Youtube";
var TYPE_VIMEO = "Vimeo";
var players = {};

/**
 * Check and load youtube api script file
 */
function loadYoutubeApi() {
    if (typeof(window.YT) == "undefined" || typeof(window.YT.Player) == "undefined") {
        var tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        var firstScriptTag = document.getElementsByTagName("script")[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }
}

/**
 * Initialize youtub video events
 */
window.onYouTubePlayerAPIReady = function () {
    $(".video-tile iframe[data-type=" + TYPE_YOUTUBE + "]").each(function () {
        var id = $(this).attr("id");
        if (id) {
            players[id] = new window.YT.Player(id);
        }
    });
};

/**
 * Initialize vimeo video events
 */
function initVimeoVideos() {
    $(".video-tile iframe[data-type=" + TYPE_VIMEO + "]").each(function () {
        var id = $(this).attr("id");
        if (id) {
            players[id] = new Vimeo.default(id);
        }
    });
}

function playVideo(videoTile) {
    var id = videoTile.find("iframe").attr("id");
    var type = videoTile.find("iframe").data("type");
    var player = players[id];

    if (videoTile.find("video").length) {
        player = videoTile.find("video");
    }

    if (!player) {
        return false;
    }

    if (id && type === TYPE_YOUTUBE && typeof(YT) != "undefined") {
        player.playVideo();
    } else if (id && type === TYPE_VIMEO) {
        player.play();
    } else {
        player[0].play();
    }
}

function pauseVideo(videoTile) {
    var id = videoTile.find("iframe").attr("id");
    var type = videoTile.find("iframe").data("type");
    var player = players[id];

    if (videoTile.find("video").length) {
        player = videoTile.find("video");
    }

    if (!player) {
        return false;
    }

    if (id && type === TYPE_YOUTUBE && typeof(YT) != "undefined") {
        player.pauseVideo();
    } else if (id && type === TYPE_VIMEO) {
        player.pause();
    } else {
        player[0].pause();
    }
}

module.exports = function () {
    loadYoutubeApi();
    initVimeoVideos();

    $(window).on("scroll", function () {
        clearTimeout($.data(this, "scrollTimer"));
        $.data(this, "scrollTimer", setTimeout(function () {
            $(".video-tile").each(function () {
                var tile = $(this);
                if (tile.isInViewport()) {
                    playVideo(tile);
                } else {
                    pauseVideo(tile);
                }
            });
        }, 250));
    });
};
