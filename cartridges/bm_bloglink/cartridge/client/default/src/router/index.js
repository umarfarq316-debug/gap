/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Articles from '../views/Articles.jsx';
import Categories from '../views/Categories.jsx';
import Tags from '../views/Tags.jsx';
import ManageArticle from '../views/ManageArticle.jsx';
import ManageMedia from '../views/ManageMedia.jsx';

const navigation = {
    articles: {
        id: 'articles',
        path: '/',
        component: <Articles />
    },
    allarticles: {
        id: 'allArticles'
    },
    categories: {
        id: 'categories',
        path: '/categories',
        component: <Categories />
    },
    tags: {
        id: 'tags',
        path: '/tags',
        component: <Tags />
    },
    managearticle: {
        id: 'manageArticle',
        path: '/managearticle',
        component: <ManageArticle />
    },
    managemedia: {
        id: 'manageMedia',
        path: '/managemedia',
        component: <ManageMedia />
    }
};

export default (
    <Routes>
        <Route
            path={navigation?.articles?.path}
            element={navigation?.articles?.component}
        />
        <Route
            path={navigation?.categories?.path}
            element={navigation?.categories?.component}
        >
            <Route path=":id" element={navigation?.categories?.component} />
        </Route>
        <Route
            path={navigation?.tags?.path}
            element={navigation?.tags?.component}
        >
            <Route path=":id" element={navigation?.tags?.component} />
        </Route>
        <Route
            path={navigation?.managearticle?.path}
            element={navigation?.managearticle?.component}
        >
            <Route path=":id" element={navigation?.manageArticle?.component} />
        </Route>
        <Route
            path={navigation?.managemedia?.path}
            element={navigation?.managemedia?.component}
        />
    </Routes>
);

export { navigation };
