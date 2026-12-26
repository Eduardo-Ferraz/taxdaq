JSON schema by example. Local currency in whole units, rates as fractions. Use latest full verified year(s) available. Same basis previous annual tax amount by category VERY desirable for modeling ticker changes. Include source URLs in sources array with descriptive labels, refer to in notes by name. No fabricated numbers. null if genuinely unavailable. 
{
 "year":2024,"period":"Calendar 2024","total":1000000000,"population":1234567,"taxNote":"short scope and basis incl. prior period & population year",
 "categories":[["Income",420000000,400000000],["Other",580000000,550000000]],
 "levels":[["Federal",600000000],["Regional",300000000],["Municipal",100000000]],
 "spending":{"period":"2024","note":"Scope, any gaps, other revenue basis etc","total":1000000,"tax":700000,"other":200000,"items":[["Health",450000],["Other",550000]]},
 "personal":{"label":"2025 • Ontario, single","income":80000,"monthly":2400,"deduction":10000,"brackets":[[0,0.10],[50000,0.20]],"credit":0,"payroll":[[0,70000,0.06]],"sales":0.13,"share":0.6,"note":"Explain assumptions, simplified parts, taxable share is editable scenario assumption"},
 "products":{"Gasoline":[0.13,0.20,1.8,"litre","notes"],"Groceries":[0,0,100,"basket","notes"],"Electricity":[],"Smartphones":[],"Cars":[],"Airline tickets":[],"Housing":[]},
 "history":[{"name":"Income tax","temporary":true,"events":[[1917,"Explain who introduced it etc."],[2020,"..."]]}],
 "sources":[["Specific title and year","https://..."]]
}
brackets=[lower threshold, marginal rate]; deduction applied to gross, credit subtract after income tax. Optional personal.regional object with deduction/brackets/credit if needed, same schema. Payroll array [lower,upper or null for infinity,rate] on gross. Products tuple [ad valorem rate applied after fixed tax, fixed excise per unit, illustrative gross price, unit, short note]. Use local scenarios, transparent simplifications, product keys EXACT. Use null instead of [] for missing. Spending gap derived as total minus tax minus other. Include notes on all limitations. Tax/spending amounts sum within rounding. Research MD can be more extensive than app data. Keep JSON notes compact. No extra software in repo.
