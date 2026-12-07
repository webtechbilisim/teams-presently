<p align="center">
  <img src="docs/logo.png" width="96" alt="Presently logosu" />
</p>

<h1 align="center">Presently</h1>

<p align="center">
  <b>Ekibiniz, canlı.</b> Microsoft Teams içinde, anlık Teams durumlarıyla birlikte yukarıdan aşağı bir kuruluş şeması.
</p>

<p align="center"><a href="README.md">English</a> · <b>Türkçe</b></p>

<p align="center">
  <img src="docs/screenshot-chart.png" alt="Presently kuruluş şeması" width="900" />
</p>

---

Presently'yi Teams'te açtığınızda **size doğrudan ya da dolaylı bağlı kişileri** düzenli bir kuruluş şemasında görürsünüz. Her kartta o kişinin uygun, toplantıda, sunum yapıyor, uzakta ya da ofis dışında olduğu yazar ve şema kendiliğinden güncellenir.

Kullanıcının ayarlayacağı bir şey yoktur. **Herkes kendi Teams hesabıyla girer.** Kim olduğunuz, hangi kiracıya (tenant) bağlı olduğunuz, hangi dili kullandığınız ve bu yüzden hangi ekibin gösterileceği bu girişten otomatik olarak alınır.

## ✨ Özellikler

- **Raporlama zinciriniz otomatik gelir.** Şemanın en üstünde her zaman giriş yapan kişi bulunur. Yöneticiler tüm organizasyonlarını, takım liderleri kendi ekiplerini, ekip üyeleri ise yalnızca kendilerini görür.
- **Anlık durum:** Uygun, Meşgul, Toplantıda, Görüşmede, Sunum yapıyor, Rahatsız etmeyin, Uzakta, Ofis dışında ve Çevrimdışı. Kartın üstündeki renkli şerit durumu tek bakışta gösterir.
- **Ekip özeti:** Her yönetici kartında ekibin kaçta kaçının çevrimiçi olduğu yazar, örneğin `7/10 çevrimiçi`.
- **Büyük ekiplere uygun:** Ekipler açılıp kapanabilir. Kalabalık ama alt kademesi olmayan ekipler kompakt bir ızgaraya toplanır. Ctrl + tekerlekle yakınlaştırabilir, sürükleyerek şemada gezinebilirsiniz.
- **Arama ve durum filtresi:** Eşleşen kişiler, yönetici zinciriyle birlikte gösterilir.
- **Departman görünümü:** Şemaya alternatif bir liste düzeni.
- **Tek tıkla işlem:** Kişi kartından sohbet, arama ya da e-posta başlatılabilir.
- **Teams'e uyum:** Teams'in temasını (açık, koyu, yüksek karşıtlık) ve dilini otomatik olarak izler.
- **Sunucu gerekmez:** Tamamen tarayıcıda çalışan statik bir sitedir. Teams içinde sessiz oturum açma (Nested App Authentication) kullanır, bu yüzden açılır pencere çıkmaz.
- **Gizliliğe saygılı:** Veriler kullanıcının tarayıcısından doğrudan Microsoft Graph'a gider. Hiçbir yerde saklanmaz ya da aracı bir sunucudan geçmez.

## 🚀 10 saniyede deneyin

```bash
git clone https://github.com/<kullanici>/presently.git
cd presently/web && python3 -m http.server 8080
```
Ardından <http://localhost:8080/?demo=1> adresini açın. Koyu tema için `&theme=dark`, Türkçe arayüz için `&lang=tr` ekleyebilirsiniz.

## 🏢 Kuruluşunuza kurun

1. **`web/` klasörünü HTTPS ile yayınlayın.** Azure Static Web Apps, GitHub Pages, Cloudflare Pages ya da benzeri bir statik barındırma yeterlidir. Derleme adımı yoktur.
2. **Microsoft Entra ID'de uygulama kaydı oluşturun.**
   - **Single-page application** platformu ekleyip şu iki yönlendirme adresini girin: `https://<alan-adiniz>/redirect.html` ve `brk-multihub://<alan-adiniz>`.
   - Microsoft Graph'tan şu **Delegated** izinleri ekleyin: `User.Read`, `User.Read.All`, `Presence.Read.All`. Ardından **Grant admin consent** düğmesine tıklayın.
3. **Uygulama kimliğini `web/config.js` dosyasına yazın.** Zorunlu tek ayar budur: `clientId: "<client-id>"`.
4. **Teams paketini oluşturup yükleyin.** `./scripts/package.sh <alan-adiniz> <client-id> "Şirket"` komutu `build/presently-teams.zip` dosyasını üretir. Bu dosyayı Teams yönetim merkezinden yükleyin.

> 💡 **Tek bir kurulumla birden çok şirkete hizmet vermek mi istiyorsunuz?** Entra uygulamasını **multi-tenant** olarak kaydedin. Presently her kullanıcının kiracısını kendi Teams oturumundan okur. Diğer şirketlerin yalnızca yönetici onayı vermesi yeterlidir.

Kiracı, kullanıcı, şemanın kökü ve dil birer ayar **değildir**. Bunlar her zaman kullanıcının kendi Teams girişinden gelir. İsteğe bağlı ayarların (yenileme sıklıkları, derinlik, fotoğraflar) listesi İngilizce README'de bulunur.

## 📌 Bilinmesi gerekenler

- Şema, Entra ID'deki **Manager** (Yönetici) alanından oluşturulur. Yöneticisi tanımlı olmayan kişiler kimsenin altında görünmez.
- Durum bilgisi belirli aralıklarla sorgulanır, bu sayede sunucuya ihtiyaç olmaz. Graph'taki durum Teams istemcisinin birkaç saniye gerisinde kalabilir.
- Yalnızca giriş yapan kişinin kendi kiracısındaki kullanıcılar gösterilir.

## 📄 Lisans

[MIT](LICENSE)
