import React from "react";
import axios from "axios";
import { useState } from "react";
import { useEffect } from "react";
import { useRef } from "react";

const App = () => {
  const [pokeSearch, setPokeSearch] = useState("");
  const [pokemons, setPokemons] = useState([]);
  const [offset, setOffset] = useState(0);
  const [focused, setFocused] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [allPokemons, setAllPokemons] = useState([]);

  const getIdFromURL = (url) => {
    return url.split("/").filter(Boolean).pop();
  };

  const getPokemons = async (offset) => {
    const res = await axios.get(
      `https://pokeapi.co/api/v2/pokemon/?offset=${offset}&limit=20`
    );
    const data = res.data.results;

    const pokemonsArr = data.map(({ name, url }) => {
      const pokemonId = getIdFromURL(url);
      const pokemonImgURL = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonId}.png`;

      return { name, pokemonImgURL };
    });

    setPokemons(pokemonsArr);
  };

  const getPokemonByName = (name, pokemonList) => {
    const pokemon = pokemonList.filter((pokemon) =>
      name.toLowerCase().includes(pokemon.name)
    );
    const pokemonId = getIdFromURL(pokemon[0].url);
    const pokemonImgURL = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonId}.png`;
    return [{ name: pokemon[0].name, pokemonImgURL }];
  };

  function debounce(fn, delay) {
    let timer;

    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fn.apply(this, args);
      }, delay);
    };
  }

  useEffect(() => {
    (async () => {
      const allPokemons = await axios.get(
        "https://pokeapi.co/api/v2/pokemon/?offset=0&limit=1350"
      );
      setAllPokemons(allPokemons.data.results);
    })();
  }, []);

  useEffect(() => {
    getPokemons(offset);
  }, [offset]);

  useEffect(() => {
    if (pokeSearch && pokeSearch.length > 0) {
      debouncedSearch(pokeSearch, allPokemons);
    }
  }, [pokeSearch, allPokemons]);

  const levenshtein = (a, b) => {
    const dp = Array.from({ length: a.length + 1 }, () => {
      return Array(b.length + 1).fill(0);
    });

    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;

    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        if (a[i - 1] === b[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = 1 + Math.min(dp[i][j - 1], dp[i - 1][j - 1], dp[i - 1][j]);
        }
      }
    }

    return dp[a.length][b.length];
  };

  const fuzzyMatch = (query, text) => {
    query = query.toLowerCase();
    text = text.toLowerCase();

    let bestRatio = 0;
    for (let i = 0; i <= text.length - query.length; i++) {
      const sub = text.slice(i, i + query.length);
      const distance = levenshtein(query, sub);
      const ratio = 1 - distance / Math.max(query.length, sub.length);
      bestRatio = Math.max(bestRatio, ratio);
    }
    return bestRatio;
  };

  const debouncedSearch = useRef(
    debounce((value, pokemonList) => {
      const resultsWithScore = pokemonList.map(({ name }) => {
        const ratio = fuzzyMatch(value, name);
        return { name, ratio };
      });

      const recommendSearch = resultsWithScore
        .filter((p) => {
          return p.ratio >= 0.4;
        })
        .sort((a, b) => {
          return b.ratio - a.ratio;
        })
        .map((p) => {
          return { name: p.name };
        });

      setSearchResults(recommendSearch);
    }, 200)
  ).current;

  return (
    <div className="main">
      <div className={`backdrop ${focused ? "show" : ""}`}></div>
      <div className="searchWrapper">
        <div className="searchInput">
          <input
            required
            value={pokeSearch}
            type="text"
            className={`${searchResults.length > 0 && "roundedInput"}`}
            placeholder="Search Pokemons"
            onFocus={() => {
              setFocused(true);
              if (pokeSearch) {
                debouncedSearch(pokeSearch, allPokemons);
              }
            }}
            onBlur={() => {
              setFocused(false);
              setSearchResults([]);
            }}
            onChange={(e) => {
              setPokeSearch(e.target.value);
            }}
          />

          {searchResults.length > 0 && (
            <div className={`result-box ${focused ? "show" : ""}`}>
              <ul>
                {searchResults.map((suggestion, idx) => {
                  return (
                    <li
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setPokeSearch(suggestion.name);
                        setSearchResults([]);
                        setFocused(false);
                        setPokemons(
                          getPokemonByName(suggestion.name, allPokemons)
                        );
                      }}
                      key={idx}
                    >
                      {suggestion.name}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="pokemons">
        <div className="controlls">
          <button className={`${offset <= 0 ? "disabled" : ""}`} onClick={() => setOffset(offset - 20)}>Previous Page</button>
          <button className={`${offset >= 1340 ? "disabled" : ""}`} onClick={() => setOffset(offset + 20)}>Next Page</button>
        </div>

        {pokemons.map(({ name, pokemonImgURL }, idx) => {
          return (
            <div key={idx} className="pokeCard">
              <img
                src={pokemonImgURL}
                alt={`${name}'s Picture`}
                className="pokeImage"
              />
              <h1>{name}</h1>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default App;
