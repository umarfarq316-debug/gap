"use strict";

var Vimeo = require("@vimeo/player");
var TYPE_YOUTUBE = "Youtube";
var TYPE_VIMEO = "Vimeo";
var player;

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
        var videoTile = $(this).closest(".video-tile");
        var id = $(this).attr("id");
        if (id) {
            new window.YT.Player(id, {
                events: {
                    onReady: function (event) {
                        videoTile.attr("data-muted", event.target.isMuted());
                    },
                    onStateChange: function (event) {
                        videoTile.attr("data-playing", (event.data === 1));
                    }
                }
            });
        }
    });
};

/**
 * Initialize vimeo video events
 */
function initVimeoVideos() {
    $(".video-tile iframe[data-type=" + TYPE_VIMEO + "]").each(function () {
        var videoTile = $(this).closest(".video-tile");
        var id = $(this).attr("id");
        if (id) {
            player = new Vimeo.default(id);

            player.on("play", function () {
                videoTile.attr("data-playing", true);
            });
            player.on("pause", function () {
                videoTile.attr("data-playing", false);
            });
            player.getMuted().then(function (muted) {
                videoTile.attr("data-muted", muted);
            });
        }
    });
}

module.exports = function () {
    loadYoutubeApi();
    initVimeoVideos();

    $(".video-tile .video-controls a").on("click", function () {
        var videoTile = $(this).closest(".video-tile");
        var id = videoTile.find("iframe").attr("id");
        var type = videoTile.find("iframe").data("type");
        var action = $(this).data("action");
        videoTile.attr("data-touched", true);

        if (id && type === TYPE_YOUTUBE && typeof(YT) != "undefined") {
            player = window.YT.get(id);

            if (player) {
                switch (action) {
                    case "play":
                        player.playVideo();
                        break;
                    case "pause":
                        player.pauseVideo();
                        break;
                    case "mute":
                        player.mute();
                        videoTile.attr("data-muted", true);
                        break;
                    case "unmute":
                        player.unMute();
                        videoTile.attr("data-muted", false);
                        break;
                }
            }
        } else if (id && type === TYPE_VIMEO) {
            player = new Vimeo.default(id);

            if (player) {
                switch (action) {
                    case "play":
                        player.play();
                        break;
                    case "pause":
                        player.pause();
                        break;
                    case "mute":
                        player.setMuted(true).then(function (muted) {
                            videoTile.attr("data-muted", muted);
                        });
                        break;
                    case "unmute":
                        player.setMuted(false).then(function (muted) {
                            videoTile.attr("data-muted", muted);
                        });
                        break;
                }
            }
        } else {
            if (videoTile.find("video").length) {
                player = videoTile.find("video");
                if (player) {
                    switch (action) {
                        case "play":
                            player[0].play();
                            videoTile.attr("data-playing", true);
                            break;
                        case "pause":
                            player[0].pause();
                            videoTile.attr("data-playing", false);
                            break;
                        case "mute":
                            player[0].muted = true;
                            videoTile.attr("data-muted", true);
                            break;
                        case "unmute":
                            player[0].muted = false;
                            videoTile.attr("data-muted", false);
                            break;
                    }
                }
            }
        }
    });

    $(window).on("resize scroll", function () {
        $(".video-tile").each(function () {
            var tile = $(this);
            if (tile.attr("data-touched") == "true") {
                return;
            }

            if (tile.isInViewport()) {
                tile.find(".play-video").trigger("click");
            }
        });
    });
};
