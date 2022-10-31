/*!
 * jQuery Bootgrid v1.3.1 - 09/11/2015
 * Copyright (c) 2014-2015 Rafael Staib (http://www.jquery-bootgrid.com)
 * Licensed under MIT http://www.opensource.org/licenses/MIT
 */
;(function ($, window, undefined)
{
    /*jshint validthis: true */
    "use strict";

    $.extend($.fn.bootgrid.Constructor.defaults.css, {
        icon: "icon fa",
        iconColumns: "fa-th-list",
        iconDown: "fa-sort-up",
        iconRefresh: "fa-sync",
        iconSearch: "fa-search",
        iconUp: "fa-sort-down",

        pagination: "pagination",
        paginationButton: "page-link",
        actions: "actions btn-group",
        search: "input-group search-group",
        // dropDownMenu: "bootgrid-dropdown btn-group",
    });

    $.extend($.fn.bootgrid.Constructor.defaults.templates, {
        pagination: '<ul class="{{css.pagination}}"></ul>',
        paginationItem: '<li class="page-item"><a class="page-link" href="#" data-page="{{ctx.page}}">{{ctx.text}}</a></li>',
        actionDropDown: "<div class=\"{{css.dropDownMenu}}\"><button class=\"btn btn-outline-secondary dropdown-toggle\" type=\"button\" data-toggle=\"dropdown\"><span class=\"{{css.dropDownMenuText}}\">{{ctx.content}}</span> <span class=\"caret\"></span><ul class=\"{{css.dropDownMenuItems}}\" role=\"menu\"></ul></div>",
        actions: '<div class="{{css.actions}}" role="group" aria-label="Actions"></div>',
        actionButton: '<button class="btn btn-outline-secondary">{{ctx.content}} {{ctx.text}}</button>',
        search: '<div class="{{css.search}}"> <div class="input-group-prepend"> <div class="input-group-text" id="btnGroupAddon2"> <i class="fas fa-search"></i> </div> </div> <input type="text" class="{{css.searchField}}" placeholder="Search ID or Name..." aria-label="Search" aria-describedby="btnGroupAddon2"> </div>',
        header: "<div id=\"{{ctx.id}}\" class=\"{{css.header}}\"><div class=\"header-row\"><div class=\"header-col\"><div class=\"actionBar btn-toolbar justify-content-between\" role=\"toolbar\" aria-label=\"Toolbar\"><p class=\"{{css.search}}\"></p> <h5 class=\"search-type\">Products</h5> <p class=\"{{css.actions}}\"></p></div></div></div></div>",
    });
})(jQuery, window);
