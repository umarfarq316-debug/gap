/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import './index.scss';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { StoreProvider } from 'easy-peasy';
import App from './App.jsx';
import store from './store';
import './helpers/_bmOverrides.js';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
    <StoreProvider store={store}>
        <HashRouter>
            <App />
        </HashRouter>
    </StoreProvider>
);
