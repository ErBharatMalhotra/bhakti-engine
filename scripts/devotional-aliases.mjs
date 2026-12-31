export const devotionalAliases=[
 ['शिव शिवा शंकर शिवम् शिवः शिवस्तोत्र शिवमानस शिवताण्डव','shiv shiva shankar mahadev mahadeva'],
 ['हनुमान हनुमत आञ्जनेय अंजनेय मारुति','hanuman hanumat anjaneya maruti'],
 ['कृष्ण कृष्णा गोपाल गोविन्द गोविंद विठ्ठल विठल','krishna krishn kanha gopal govind vitthal vithal'],
 ['राम रामः रामायण रामचरित रामरक्ष','ram rama ramayan ramayana ramcharit'],
 ['गणेश गणपति गणपती विनायक','ganesh ganesha ganpati ganapati vinayak'],
 ['लक्ष्मी महालक्ष्मी','lakshmi laxmi mahalakshmi'],
 ['दुर्गा चण्डी चंडी देवी भगवती','durga chandi devi devi mahatmya'],
 ['सरस्वती शारदा','saraswati sarasvati sharda'],
 ['विष्णु विष्णो नारायण','vishnu vishnu sahasranama narayan narayana'],
 ['सूर्य आदित्य','surya sun aditya'],
 ['तुकाराम तुका','tukaram tukaram gatha'],
 ['ज्ञानेश्वर ज्ञानेश्वरी ज्ञानदेव','jnaneshwar dnyaneshwar jnaneshwari'],
 ['मीराबाई मीरां मीरांबाई मीराबा़ई মীরাবাঈ','meera mira mirabai'],
 ['कबीर कबीरः','kabir kabeer'],
 ['तुलसी तुलसीदास','tulsi tulsidas']
].map(([names,aliases])=>({names:names.split(' '),aliases}));
export function searchAliases(title){
 const t=String(title||'');
 return devotionalAliases.filter(x=>x.names.some(n=>t.includes(n))).map(x=>x.aliases).join(' ');
}
