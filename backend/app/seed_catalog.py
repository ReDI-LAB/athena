from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import CatalogTerm, MunichDistrict, RepairCostBenchmark

# Nur Übersetzungen & Keywords für eure exakt 2 Kategorien + Produkte/Reparaturen
TERM_METADATA = {
    # --- NUR EURE 2 KATEGORIEN ---
    "electronics": ("Electronics", "Elektronik", "electronics,elektronik,technik,gerät"),
    "textiles": ("Textiles & Shoes", "Textilien & Schuhe", "textiles,textilien,kleidung,clothes,shoes,schuhe"),

    # --- PRODUCTS ---
    "smartphone": ("Smartphone", "Smartphone / Handy", "smartphone,phone,fone,handy,iphone,samsung,mobiltelefon"),
    "tablet": ("Tablet", "Tablet", "tablet,ipad,galaxy tab"),
    "laptop": ("Laptop", "Laptop / Notebook", "laptop,notebook,macbook,computer,pc"),
    "tv": ("TV / Television", "Fernseher / TV", "tv,television,fernseher,bildschirm,monitor"),
    "coffee_machine": ("Coffee Machine", "Kaffeemaschine", "coffee machine,coffeemaker,kaffeemaschine,vollautomat,espressomaschine"),
    "washing_machine": ("Washing Machine", "Waschmaschine", "washing machine,washer,waschmaschine"),
    "vacuum_cleaner": ("Vacuum Cleaner", "Staubsauger", "vacuum,vacuum cleaner,staubsauger,dyson"),
    "hair_dryer": ("Hair Dryer", "Föhn / Haartrockner", "hair dryer,hairdryer,föhn,fön,haartrockner"),
    "toaster": ("Toaster", "Toaster", "toaster"),
    "jeans": ("Jeans / Trousers", "Jeans / Hose", "jeans,pants,trousers,hose"),
    "jacket": ("Jacket / Coat", "Jacke / Mantel", "jacket,coat,jacke,mantel"),
    "sweater": ("Sweater", "Pullover", "sweater,pullover,pulli,strickjacke"),
    "shirt": ("Shirt / Blouse", "Hemd / Bluse", "shirt,blouse,hemd,bluse,t-shirt"),
    "shoes": ("Shoes", "Schuhe", "shoes,sneaker,boots,schuhe,stiefel"),
    "backpack": ("Backpack / Bag", "Rucksack / Tasche", "backpack,bag,rucksack,tasche"),

    # --- REPAIR TYPES ---
    "display": ("Broken Screen / Display", "Displaybruch / Bildschirm", "display,screen,scrin,glass,glas,bildschirm,riss,cracked"),
    "battery": ("Battery Replacement", "Akku-Tausch", "battery,akku,batterie,lädt nicht,charging"),
    "charging_port": ("Charging Port", "Ladebuchse", "charging port,port,usb,ladebuchse,anschluss,wackelkontakt"),
    "keyboard": ("Keyboard", "Tastatur", "keyboard,keys,tastatur,taste"),
    "power_board": ("Power Board", "Netzteil / Platine", "power board,power,netzteil,platine,geht nicht an"),
    "backlight": ("Backlight", "Hintergrundbeleuchtung", "backlight,hintergrundbeleuchtung,dunkel"),
    "pump": ("Water Pump", "Wasserpumpe / Pumpe", "pump,pumpe,wasserpumpe,pumpt nicht"),
    "door_seal": ("Door Seal", "Türdichtung / Dichtung", "door seal,seal,gasket,dichtung,türdichtung,undicht"),
    "brewing_unit": ("Brewing Unit", "Brühgruppe", "brewing unit,brühgruppe,brüheinheit"),
    "seals": ("Seals / Rings", "Dichtungen", "seals,dichtungen,o-ring,tropft"),
    "motor": ("Motor", "Motor", "motor,antrieb"),
    "cable": ("Power Cable", "Stromkabel / Kabel", "cable,cord,wire,kabel,stromkabel"),
    "switch": ("Switch / Button", "Schalter / Knopf", "switch,schalter,knopf"),
    "heating_element": ("Heating Element", "Heizelement", "heating element,heating,heizelement,heizt nicht,kalt"),
    "zipper": ("Zipper", "Reißverschluss", "zipper,zip,reißverschluss,klemmt"),
    "hole": ("Hole / Tear", "Loch / Riss", "hole,tear,rip,loch,riss,flicken"),
    "shorten": ("Shorten / Hem", "Kürzen / Säumen", "shorten,hem,kürzen,umschlagen"),
    "lining": ("Inner Lining", "Innenfutter", "lining,futter,innenfutter"),
    "button": ("Button", "Knopf annähen", "button,knopf"),
    "seam": ("Open Seam", "Offene Naht", "seam,stitch,naht,aufgegangen"),
    "sole": ("Shoe Sole", "Schuhsohle", "sole,sohle"),
    "heel": ("Shoe Heel", "Schuhabsatz", "heel,absatz"),
    "strap": ("Strap / Belt", "Träger / Gurt", "strap,belt,träger,gurt,riemen"),
}

INITIAL_DISTRICTS = [
    ("Altstadt-Lehel", "80331,80333,80335,80538,80539"),
    ("Ludwigsvorstadt-Isarvorstadt", "80335,80336,80337,80469"),
    ("Maxvorstadt", "80333,80335,80539,80797,80798,80799"),
    ("Schwabing-West", "80796,80797,80798,80799,80801,80803,80804"),
    ("Au-Haidhausen", "81541,81543,81667,81669,81671,81675,81677"),
    ("Sendling", "81369,81371,81373,81379"),
    ("Sendling-Westpark", "80686,81369,81373,81377"),
    ("Schwanthalerhöhe", "80335,80339,80686"),
    ("Neuhausen-Nymphenburg", "80634,80636,80637,80638,80639"),
    ("Moosach", "80637,80992,80993,80997"),
    ("Milbertshofen-Am Hart", "80807,80809,80937,80939"),
    ("Schwabing-Freimann", "80802,80803,80804,80805,80939"),
    ("Bogenhausen", "81675,81677,81679,81925,81927,81929"),
    ("Berg am Laim", "81671,81673,81735,81825"),
    ("Trudering-Riem", "81825,81827,81829"),
    ("Ramersdorf-Perlach", "81539,81549,81669,81671,81735,81737,81739"),
    ("Obergiesing-Fasangarten", "81539,81541,81547,81549"),
    ("Untergiesing-Harlaching", "81543,81545,81547"),
    ("Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln", "81379,81475,81476,81477,81479"),
    ("Hadern", "80689,81375,81377"),
    ("Pasing-Obermenzing", "81241,81243,81245,81247"),
    ("Aubing-Lochhausen-Langwied", "81243,81245,81249"),
    ("Allach-Untermenzing", "80995,80997,80999"),
    ("Feldmoching-Hasenbergl", "80933,80935,80995"),
    ("Laim", "80686,80687,80689"),
]


async def seed_catalog_and_districts(db: AsyncSession):
    #await db.execute(delete(CatalogTerm))
    existing_term = (await db.execute(select(CatalogTerm).limit(1))).scalar_one_or_none()
    if not existing_term:
        rows = (await db.execute(
            select(
                RepairCostBenchmark.category,
                RepairCostBenchmark.product_type,
                RepairCostBenchmark.repair_type,
            ).distinct()
        )).all()

        seen_categories, seen_products, seen_repairs = set(), set(), set()

        for cat, prod, rep in rows:
            if cat and cat not in seen_categories:
                seen_categories.add(cat)
                en, de, kw = TERM_METADATA.get(cat, (cat.title(), cat.title(), cat))
                db.add(CatalogTerm(term_type="category", key=cat, parent_key=None, label_en=en, label_de=de, keywords=kw))

            if prod and prod not in seen_products:
                seen_products.add(prod)
                en, de, kw = TERM_METADATA.get(prod, (prod.replace("_", " ").title(), prod.replace("_", " ").title(), prod.replace("_", " ")))
                db.add(CatalogTerm(term_type="product_type", key=prod, parent_key=cat, label_en=en, label_de=de, keywords=kw))

            if rep and rep not in seen_repairs:
                seen_repairs.add(rep)
                en, de, kw = TERM_METADATA.get(rep, (rep.replace("_", " ").title(), rep.replace("_", " ").title(), rep.replace("_", " ")))
                db.add(CatalogTerm(term_type="repair_type", key=rep, parent_key=None, label_en=en, label_de=de, keywords=kw))

    existing_dist = (await db.execute(select(MunichDistrict).limit(1))).scalar_one_or_none()
    if not existing_dist:
        for name, plz in INITIAL_DISTRICTS:
            db.add(MunichDistrict(name=name, postal_codes=plz))

    await db.commit()