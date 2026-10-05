export type Pagination = { page:number; pageSize:number; offset:number; limit:number };

export function parsePagination(request:Request,defaults:{pageSize?:number;maxPageSize?:number}={}):Pagination {
  const url=new URL(request.url);
  const page=Math.max(1,Number(url.searchParams.get("page")??1)||1);
  const max=Math.max(1,defaults.maxPageSize??250);
  const pageSize=Math.min(max,Math.max(1,Number(url.searchParams.get("pageSize")??defaults.pageSize??50)||50));
  return {page,pageSize,offset:(page-1)*pageSize,limit:pageSize};
}

export function paginationMeta(p:Pagination,count?:number|null){
  return {page:p.page,pageSize:p.pageSize,offset:p.offset,hasNext:count==null?undefined:count>p.offset+p.limit};
}
