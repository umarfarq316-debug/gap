"use strict";

/**
 * @namespace GaiaxBlog
 */

var server = require("server");

/**
 * Blog-List
 */
server.get("List", function (req, res, next) {
    res.render("/gaiaxblog/gaiaxBlogList");

    next();
});

/**
 * Blog-Article
 */
server.get("Article", function (req, res, next) {
    res.render("/gaiaxblog/gaiaxBlogArticle");

    next();
});

module.exports = server.exports();

