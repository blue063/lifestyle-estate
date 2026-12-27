import Estate from "@/components/estate";
import {getSite,metadataFor} from "@/lib/site";
export const generateMetadata=()=>metadataFor(undefined,true);
export default async function AlternatePage(){
  return <Estate site={await getSite()} layout="gallery"/>;
}
