import { Routes } from '@angular/router';
import { Drink } from './drink/drink';
import { Home } from './home/home';

export const routes: Routes = [
    { path: '', component: Home},
    { path: 'drink', component: Drink }
];
