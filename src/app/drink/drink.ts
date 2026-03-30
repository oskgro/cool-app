import { Component, inject } from "@angular/core";
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable, combineLatest } from "rxjs";
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: "app-drink",
  standalone: true,
  imports: [CommonModule, HttpClientModule, MatButtonModule, MatMenuModule],
  templateUrl: "./drink.html",
  styleUrl: "./drink.css",
})
export class Drink {
  private http = inject(HttpClient);
  
  activeTab = "cocktails";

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
            id: id,
            name: ingredient?.name || '???',
            owned: ownedIds.includes(id),
            ownedReplacement: (() => {
              const ownedId = ingredient?.exchangeWith?.find(e => ownedIds.includes(e));
              
              return ownedId 
                ? ingredients.find(i => i.id === ownedId)?.name 
                : undefined;
            })()
          };
        })
      }));
    }) 
  );

  displayIngredients$ = combineLatest([
    this.ingredients$,
    this.ownedIngredients$
  ]).pipe(
    map(([ingredients, ownedIngredients]) => {
      return ingredients.map(ing => ({
        ...ing,
        owned: ownedIngredients.includes(ing.id)
      }));
    })
  );

  private owned: number[] = [];

  ngOnInit() {
 
  }

  ngAfterViewInit() {
    this.ownedIngredients$.subscribe(data => {
      this.owned = data;

      //console.log(JSON.stringify(this.owned));
    })

    this.displayIngredients$.subscribe(data => {
      console.log(data);
    })

    this.displayCocktails$.subscribe(data => {

      //console.log(data);
    })
  }

  selectSortMenu(option: string) {
    this.displayCocktails$ = combineLatest([
      this.displayCocktails$
    ]).pipe(
      map(([displayCocktails]) => {
        return displayCocktails.sort((c1, c2) => option === "sort_by_id" ? sortById(c1, c2) : sortByAvailable(c1, c2));
      }) 
    );
  }

  hasReplacement$(ingId: number): Observable<boolean> {
    return this.ingredients$.pipe(
      map(ingredients => {
        const found = ingredients.find(i => i.id === ingId);
        // Kolla om ingrediensen finns, har listan och att listan inte är tom
        console.log(found?.name + " " + !!(found && found.exchangeWith && found.exchangeWith.length > 0))
        return !!(found && found.exchangeWith && found.exchangeWith.length > 0);
      })
    );
  }
}

function sortById(c1: any, c2: any) {
  return c1.id - c2.id;
}

function sortByAvailable(c1: any, c2: any) {
  if (c1.allIngredientsOwned !== c2.allIngredientsOwned) {
    return c1.allIngredientsOwned ? -1 : 1;
  }

  return c1.id - c2.id;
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
