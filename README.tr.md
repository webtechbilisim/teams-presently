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

Örnek verilerle görmek için **<https://webtechbilisim.github.io/teams-presently/?demo=1&lang=tr>** adresini açın. Koyu tema için `&theme=dark` ekleyebilirsiniz.

Ya da kendi bilgisayarınızda çalıştırın:
```bash
git clone https://github.com/webtechbilisim/teams-presently.git
cd teams-presently/web && python3 -m http.server 8080
# http://localhost:8080/?demo=1&lang=tr
```

## 🏢 Kuruluşunuza kurun

Presently tek bir ortak adresten sunulur: **`https://webtechbilisim.github.io/teams-presently/`**. Kuruluşunuzun hiçbir şey barındırması gerekmez; yalnızca kendi Entra uygulamasını kaydeder ve kendi Teams paketini yükler. Uygulama kimliğiniz (client ID) bu paketin içinde, sekme adresinde (`index.html?clientId=…`) taşınır. Böylece aynı site her kuruluşa kendi oturum açma ayarıyla hizmet verir.

Bir Microsoft 365 kiracısı (tenant) ve yönetici onayı verebilecek bir kişi gerekir.

**1. Microsoft Entra ID'de uygulama kaydı oluşturun** (kendi kiracınızda).
- *App registrations → New registration*; tek kiracılı (single tenant) kayıt yeterlidir.
- *Authentication → Add a platform →* **Single-page application** seçip şu yönlendirme adreslerini girin:
  - `https://webtechbilisim.github.io/teams-presently/redirect.html`
  - `brk-multihub://webtechbilisim.github.io` (Teams içinde sessiz oturum açmayı sağlar)
- *API permissions → Microsoft Graph → Delegated:* `User.Read`, `User.Read.All`, `Presence.Read.All`
- **Grant admin consent** düğmesine tıklayın ve **Application (client) ID** değerini kopyalayın.

**2. Teams paketinizi oluşturun:**
```bash
./scripts/package.sh <client-id> "Şirket Adı"
# → build/presently-teams.zip
```
Betik, kullanılacak yönlendirme adreslerini de yazdırır. Sürümler arasında aynı Teams uygulama kimliğini korumak için `TEAMS_APP_ID`, güncelleme yayınlarken de `APP_VERSION` (örneğin `1.0.1`) ortam değişkenini kullanın. Linux, macOS ve Windows'ta (Git Bash) çalışır.

**3. Zip dosyasını yükleyin:** **Teams yönetim merkezi** → *Teams apps → Manage apps → Upload*. Ardından bir kurulum ilkesiyle (setup policy) herkese sabitleyebilirsiniz. Yalnızca kendiniz denemek için *Uygulamalar → Uygulamalarınızı yönetin → Özel uygulama yükle* yolunu kullanın.

### Kendi kopyanızı barındırmak

Yalnızca kendi incelediğiniz kodu çalıştırmak isterseniz bu repoyu fork'layıp `web/` klasörünü kendi HTTPS adresinizde yayınlayın; her şey aynı şekilde çalışır. GitHub Pages hazırdır: *Settings → Pages → Source* ayarını **GitHub Actions** yaptığınızda, repodaki iş akışı (`.github/workflows/pages.yml`) `main` dalına yapılan her push'ta `web/` klasörünü yayınlar. Azure Static Web Apps, Cloudflare Pages ya da nginx de olur; derleme adımı yoktur. Paketi oluştururken site adresinizi üçüncü argüman olarak verin:
```bash
./scripts/package.sh <client-id> "Şirket Adı" https://presently.sirketiniz.com
```
Yönlendirme adresi olarak da `https://<siteniz>/redirect.html` ve `brk-multihub://<alan-adiniz>` kullanın.

`web/config.js` içindeki isteğe bağlı ayarlar (yenileme sıklıkları, derinlik, fotoğraflar) o kurulumu kullanan herkes için geçerlidir; ortak sitede varsayılan değerlerinde kalır. Ayrıntılar İngilizce README'dedir. Kiracı, kullanıcı, şemanın kökü ve dil birer ayar **değildir**; her zaman kullanıcının kendi Teams girişinden gelir.

## 🔐 Güven modeli

- **Kod, kullanıcılarınızın Graph token'larıyla çalışır.** Ortak sitede kullanıcılarınızın yüklediği JavaScript, bu reponun `main` dalında ne varsa odur ve `main` dalına yapılan her push aynı anda bütün kuruluşlarda canlıya çıkar. Kurmadan önce kodu ve geçmişini inceleyin. Hangi sürümün çalıştığını tam olarak kendiniz belirlemek isterseniz kendi kopyanızı barındırın (yukarıya bakın); sistem aynı şekilde çalışır.
- **URL'deki client ID gizli bir bilgi değildir.** Tek sayfalık uygulamaların istemci kimlikleri tasarım gereği herkese açıktır ve hiçbir yerde istemci sırrı (client secret) kullanılmaz. Sayfayı başka bir `clientId` ile açan biri yalnızca kendi hesabıyla oturum açar ve yalnızca kendi verisini görür.
- **Veriler kullanıcının cihazından Microsoft Graph dışında hiçbir yere gitmez.** Sunucu, veritabanı ya da analitik araç yoktur. Ayrıntılar için [gizlilik sayfası](https://webtechbilisim.github.io/teams-presently/privacy.html).

## 📌 Bilinmesi gerekenler

- Şema, Entra ID'deki **Manager** (Yönetici) alanından oluşturulur. Yöneticisi tanımlı olmayan kişiler kimsenin altında görünmez.
- Durum bilgisi belirli aralıklarla sorgulanır, bu sayede sunucuya ihtiyaç olmaz. Graph'taki durum Teams istemcisinin birkaç saniye gerisinde kalabilir.
- Yalnızca giriş yapan kişinin kendi kiracısındaki kullanıcılar gösterilir.

## 🤝 Katkıda bulunun

Presently bir topluluk projesidir; hata kayıtları, fikirler ve pull request'ler memnuniyetle karşılanır. Değişikliklerin nasıl kabul edildiği (her değişiklik incelenen bir pull request'ten geçer) [CONTRIBUTING.md](CONTRIBUTING.md) dosyasında anlatılır. Sorularınızı [Discussions](https://github.com/webtechbilisim/teams-presently/discussions) bölümünde sorabilirsiniz. Güvenlik açıklarını herkese açık kayıtla değil, [SECURITY.md](SECURITY.md) dosyasında anlatıldığı gibi gizli olarak bildirin. Katılan herkes [davranış kurallarına](CODE_OF_CONDUCT.md) uyar.

## 📄 Lisans

[MIT](LICENSE)
