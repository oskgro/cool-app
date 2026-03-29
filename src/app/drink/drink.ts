import { Component, inject } from "@angular/core";
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable, combineLatest } from "rxjs";

@Component({
  selector: "app-drink",
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  templateUrl: "./drink.html",
  styleUrl: "./drink.css",
})
export class Drink {
  private http = inject(HttpClient);
  
  available = false;

  cocktails$ = this.http.get<{ cocktails: Cocktail[] }>('assets/cocktails.json')
    .pipe(map(data => data.cocktails));
  ingredients$ = this.http.get<{ ingredients: Ingredient[] }>('assets/ingredients.json')
    .pipe(map(data => data.ingredients));
  ownedIngredients$ = this.http.get<{ oskar: number[] }>('assets/owned-ingredients.json')
    .pipe(map(data => data.oskar));

  displayCocktails$ = combineLatest([
    this.cocktails$, 
    this.ingredients$,
    this.ownedIngredients$
  ]).pipe(
    map(([cocktails, ingredients, ownedIds]) => {
      return cocktails.map(cocktail => ({
        ...cocktail,
        allIngredientsOwned: !cocktail.ingredients.some(ing => !ownedIds.includes(ing)),
        ingredientsPopulated: cocktail.ingredients.map(id => {
          const ingredient = ingredients.find(i => i.id === id)
          return {
            name: ingredient?.name || '???',
            owned: ownedIds.includes(id)
          };
        })
      }));
    }) 
  );

  private owned: number[] = [];

  ngOnInit() {
 
  }

  ngAfterViewInit() {
    this.ownedIngredients$.subscribe(data => {
      this.owned = data;

      console.log(JSON.stringify(this.owned));
    })

    this.displayCocktails$.subscribe(data => {

      console.log(data);
    })
  }


}

interface Cocktail {
  id: number,
  name: string,
  ingredients: number[],
  garnish: string
}

interface Ingredient {
  id: number,
  name: string,
  categories: string[],
  exchangeWith: number[]
}
