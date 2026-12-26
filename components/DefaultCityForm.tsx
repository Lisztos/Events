// Plain form posts, so choosing a default city works without JavaScript.

export function DefaultCityForm({ city, isDefault, back }: { city: string; isDefault: boolean; back: string }) {
  return (
    <form method="post" action="/prefs/city" className="default-city">
      <input type="hidden" name="back" value={back} />
      {isDefault ? (
        <>
          <span className="default-city-on">Your default city</span>
          <button type="submit" name="city" value="" className="linkish">
            Clear
          </button>
        </>
      ) : (
        <button type="submit" name="city" value={city} className="linkish">
          Make this my default city
        </button>
      )}
    </form>
  );
}
